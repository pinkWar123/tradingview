using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Amazon.Lambda.APIGatewayEvents;
using Amazon.Lambda.Core;
using Newtonsoft.Json;

namespace tradingview.AuthService.src
{
    public class GetUserFunction
    {
        public APIGatewayHttpApiV2ProxyResponse Handler(APIGatewayHttpApiV2ProxyRequest request, ILambdaContext context)
        {
            try
            {
                var claims = request.RequestContext.Authorizer.Jwt.Claims;

                if (claims == null)
                {
                    return new APIGatewayHttpApiV2ProxyResponse
                    {
                        StatusCode = 401,
                        Body = JsonConvert.SerializeObject(new { error = "Unauthorized or missing claims" }),
                        Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
                    };
                }

                // Extract useful info
                var username = claims.ContainsKey("cognito:username") ? claims["cognito:username"] : null;
                var email = claims.ContainsKey("email") ? claims["email"] : null;
                var sub = claims.ContainsKey("sub") ? claims["sub"] : null;

                var response = new
                {
                    username,
                    email,
                    userId = sub,
                    claims
                };

                return new APIGatewayHttpApiV2ProxyResponse
                {
                    StatusCode = 200,
                    Body = JsonConvert.SerializeObject(response),
                    Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
                };
            }
            catch (Exception ex)
            {
                context.Logger.LogError($"[GetUser] Error: {ex}");
                return new APIGatewayHttpApiV2ProxyResponse
                {
                    StatusCode = 500,
                    Body = JsonConvert.SerializeObject(new { error = "Internal server error" }),
                    Headers = new Dictionary<string, string> { { "Content-Type", "application/json" } }
                };
            }
        }
    }
}