using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Amazon.CognitoIdentityProvider;
using Amazon.CognitoIdentityProvider.Model;
using Amazon.Lambda.APIGatewayEvents;
using Amazon.Lambda.Core;
using Newtonsoft.Json;

namespace tradingview.AuthService.src
{
    public class ConfirmRegistrationDto
    {
        public string Username { get; set; } = string.Empty;
        public string ConfirmationCode { get; set; } = string.Empty;
    }

    public class ConfirmRegistrationFunction
    {
        private readonly IAmazonCognitoIdentityProvider _cognitoClient;

        public ConfirmRegistrationFunction()
        {
            _cognitoClient = new AmazonCognitoIdentityProviderClient();
        }

        public async Task<APIGatewayProxyResponse> Handler(APIGatewayProxyRequest request, ILambdaContext context)
        {
            try
            {
                if (string.IsNullOrEmpty(request.Body))
                    return Response(400, new { error = "Missing request body" });

                var dto = JsonConvert.DeserializeObject<ConfirmRegistrationDto>(request.Body);

                if (dto == null || string.IsNullOrWhiteSpace(dto.Username) || string.IsNullOrWhiteSpace(dto.ConfirmationCode))
                    return Response(422, new { error = "Username and confirmation code are required" });

                var clientId = Environment.GetEnvironmentVariable("CLIENT_ID");
                if (string.IsNullOrEmpty(clientId))
                    return Response(500, new { error = "CLIENT_ID not configured" });

                var confirmRequest = new ConfirmSignUpRequest
                {
                    ClientId = clientId,
                    Username = dto.Username,
                    ConfirmationCode = dto.ConfirmationCode
                };

                await _cognitoClient.ConfirmSignUpAsync(confirmRequest);

                return Response(200, new { message = "User confirmed successfully" });
            }
            catch (CodeMismatchException)
            {
                return Response(400, new { error = "Invalid confirmation code" });
            }
            catch (ExpiredCodeException)
            {
                return Response(400, new { error = "Confirmation code expired" });
            }
            catch (UserNotFoundException)
            {
                return Response(404, new { error = "User not found" });
            }
            catch (Exception ex)
            {
                context.Logger.LogError($"[ConfirmRegistration] Error: {ex}");
                return Response(500, new { error = "Internal server error" });
            }
        }

        private static APIGatewayProxyResponse Response(int code, object body) =>
            new APIGatewayProxyResponse
            {
                StatusCode = code,
                Body = JsonConvert.SerializeObject(body),
                Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
            };
    }
}