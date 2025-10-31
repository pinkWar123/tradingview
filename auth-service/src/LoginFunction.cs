using Newtonsoft.Json;
using Amazon.CognitoIdentityProvider;
using Amazon.CognitoIdentityProvider.Model;
using Amazon.Lambda.APIGatewayEvents;
using Amazon.Lambda.Core;

[assembly: LambdaSerializer(typeof(Amazon.Lambda.Serialization.SystemTextJson.DefaultLambdaJsonSerializer))]

namespace tradingview.AuthService.src
{
    public class LoginDto
    {
        public string Username { get; set; }
        public string Password { get; set; }
    }
    public class LoginFunction
    {
        private readonly IAmazonCognitoIdentityProvider _cognitoClient;

        public LoginFunction()
        {
            _cognitoClient = new AmazonCognitoIdentityProviderClient();
        }

        public async Task<APIGatewayProxyResponse> Handler(APIGatewayProxyRequest request, ILambdaContext context)
        {
            try
            {
                // Parse request body (username, password)
                var body = JsonConvert.DeserializeObject<LoginDto>(request.Body);
                if (body == null || string.IsNullOrEmpty(body.Username) || string.IsNullOrEmpty(body.Password))
                {
                    return new APIGatewayProxyResponse
                    {
                        StatusCode = 400,
                        Body = JsonConvert.SerializeObject(new { error = "Invalid request body 123" }),
                        Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
                    };
                }

                var username = body.Username;
                var password = body.Password;

                context.Logger.LogInformation($"Attempting login for user: {username}");
                context.Logger.LogInformation($"Using password: {password}");

                var authRequest = new AdminInitiateAuthRequest
                {
                    UserPoolId = Environment.GetEnvironmentVariable("USER_POOL_ID"),
                    ClientId = Environment.GetEnvironmentVariable("CLIENT_ID"),
                    AuthFlow = AuthFlowType.ADMIN_NO_SRP_AUTH,
                    AuthParameters = new Dictionary<string, string>
                    {
                        { "USERNAME", username },
                        { "PASSWORD", password }
                    }
                };

                var response = await _cognitoClient.AdminInitiateAuthAsync(authRequest);

                context.Logger.LogInformation(JsonConvert.SerializeObject(response));

                return new APIGatewayProxyResponse
                {
                    StatusCode = 200,
                    Body = JsonConvert.SerializeObject(new
                    {
                        accessToken = response.AuthenticationResult.AccessToken,
                        idToken = response.AuthenticationResult.IdToken,
                        refreshToken = response.AuthenticationResult.RefreshToken
                    }),
                    Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
                };
            }
            catch (Exception ex)
            {
                context.Logger.LogError($"Login failed: {ex.Message}");

                return new APIGatewayProxyResponse
                {
                    StatusCode = 400,
                    Body = JsonConvert.SerializeObject(new { error = ex.Message }),
                    Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
                };
            }
        }
    }
}