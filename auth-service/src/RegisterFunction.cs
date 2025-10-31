using System.Text.RegularExpressions;
using Amazon.CognitoIdentityProvider;
using Amazon.CognitoIdentityProvider.Model;
using Amazon.Lambda.APIGatewayEvents;
using Amazon.Lambda.Core;
using Newtonsoft.Json;


namespace tradingview.AuthService.src
{
    public class RegisterDto
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
    }

    public class RegisterFunction
    {
        private readonly IAmazonCognitoIdentityProvider _cognitoClient;

        public RegisterFunction()
        {
            _cognitoClient = new AmazonCognitoIdentityProviderClient();
        }

        public async Task<APIGatewayProxyResponse> Handler(APIGatewayProxyRequest request, ILambdaContext context)
        {
            try
            {
                if (string.IsNullOrEmpty(request.Body))
                    return Response(400, new { error = "Missing request body" });

                RegisterDto? dto;
                try
                {
                    dto = JsonConvert.DeserializeObject<RegisterDto>(request.Body);
                    context.Logger.LogInformation($"[Register] Received DTO: {JsonConvert.SerializeObject(dto)}");
                }
                catch
                {
                    return Response(400, new { error = "Invalid JSON body" });
                }

                // 🧠 Validate input
                var validationError = ValidateInput(dto);
                if (!string.IsNullOrEmpty(validationError))
                    return Response(422, new { error = validationError });

                var userPoolId = Environment.GetEnvironmentVariable("USER_POOL_ID");
                if (string.IsNullOrEmpty(userPoolId))
                    return Response(500, new { error = "USER_POOL_ID is not configured" });

                // 🧩 Tạo user trong Cognito
                var signUpRequest = new SignUpRequest
                {
                    ClientId = Environment.GetEnvironmentVariable("CLIENT_ID"),
                    Username = dto.Username,
                    Password = dto.Password,
                    UserAttributes = new List<AttributeType>
                    {
                        new AttributeType { Name = "email", Value = dto.Email }
                    }
                };

                var signUpResponse = await _cognitoClient.SignUpAsync(signUpRequest);

                return Response(200, new
                {
                    message = "User registered successfully",
                    confirmed = signUpResponse.UserConfirmed
                });
            }
            catch (UsernameExistsException)
            {
                return Response(409, new { error = "Username already exists" });
            }
            catch (InvalidPasswordException)
            {
                return Response(400, new { error = "Password does not meet Cognito policy" });
            }
            catch (Exception ex)
            {
                context.Logger.LogError($"[Register] Unexpected error: {ex}");
                return Response(500, new { error = "Internal server error" });
            }
        }

        // 🔒 Validate theo password policy Cognito
        private static string? ValidateInput(RegisterDto dto)
        {
            if (dto == null)
                return "Invalid request body";

            if (string.IsNullOrWhiteSpace(dto.Username))
                return "Username is required";

            if (string.IsNullOrWhiteSpace(dto.Email) || !Regex.IsMatch(dto.Email, @"^[^@\s]+@[^@\s]+\.[^@\s]+$"))
                return "Invalid email address";

            if (string.IsNullOrWhiteSpace(dto.Password))
                return "Password is required";

            if (dto.Password.Length < 8)
                return "Password must be at least 8 characters long";

            if (!Regex.IsMatch(dto.Password, @"[0-9]"))
                return "Password must contain at least one number";

            if (!Regex.IsMatch(dto.Password, @"[a-z]"))
                return "Password must contain at least one lowercase letter";

            if (!Regex.IsMatch(dto.Password, @"[A-Z]"))
                return "Password must contain at least one uppercase letter";

            if (!Regex.IsMatch(dto.Password, @"[!@#$%^&*(),.?""':{}|<>]"))
                return "Password must contain at least one special character";

            return null;
        }

        private static APIGatewayProxyResponse Response(int statusCode, object body) =>
            new APIGatewayProxyResponse
            {
                StatusCode = statusCode,
                Body = JsonConvert.SerializeObject(body),
                Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
            };
    }
}