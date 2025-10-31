import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigwv2 from '@aws-cdk/aws-apigatewayv2-alpha';
import * as integrations from '@aws-cdk/aws-apigatewayv2-integrations-alpha';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as authorizers from '@aws-cdk/aws-apigatewayv2-authorizers-alpha';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import { Construct } from 'constructs';
import * as fs from 'fs';
import * as path from 'path';
// import * as sqs from 'aws-cdk-lib/aws-sqs';

export class BackendStack extends cdk.Stack {
  public readonly apiUrlOutput: cdk.CfnOutput;
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // The code that defines your stack goes here

    // example resource
    // const queue = new sqs.Queue(this, 'InfraQueue', {
    //   visibilityTimeout: cdk.Duration.seconds(300)
    // });

    const userPool = new cognito.UserPool(this, 'IeltsUserPool', {
      userPoolName: 'IeltsUserPool',
      selfSignUpEnabled: true,
      signInAliases: { username: true, email: true },
      standardAttributes: { email: { required: true, mutable: true } },
    });

    const userPoolClient = new cognito.UserPoolClient(this, 'IeltsUserPoolClient', {
      userPool,
      generateSecret: false,
      authFlows: { adminUserPassword: true, userPassword: true },
    });

    // 🚀 1. Lambda function
    const loginFunction = new lambda.Function(this, 'LoginFunction', {
      runtime: lambda.Runtime.DOTNET_8,
      handler: 'auth-service::tradingview.AuthService.src.LoginFunction::Handler',
      code: lambda.Code.fromAsset('../auth-service/src/bin/Release/net8.0/publish'),
      timeout: cdk.Duration.seconds(30),
      environment: {
        STAGE: 'dev',
        USER_POOL_ID: userPool.userPoolId,
        CLIENT_ID: userPoolClient.userPoolClientId,
      },
    });

    loginFunction.addToRolePolicy(new iam.PolicyStatement({
      actions: ['cognito-idp:AdminInitiateAuth', 'cognito-idp:InitiateAuth'],
      resources: [userPool.userPoolArn],
    }));

    const registerFunction = new lambda.Function(this, 'RegisterFunction', {
      runtime: lambda.Runtime.DOTNET_8,
      handler: 'auth-service::tradingview.AuthService.src.RegisterFunction::Handler',
      code: lambda.Code.fromAsset('../auth-service/src/bin/Release/net8.0/publish'),
      timeout: cdk.Duration.seconds(30),
      environment: {
        STAGE: 'dev',
        USER_POOL_ID: userPool.userPoolId,
        CLIENT_ID: userPoolClient.userPoolClientId,
      },
    });
    registerFunction.addToRolePolicy(new iam.PolicyStatement({
      actions: [
        'cognito-idp:SignUp',
      ],
      resources: [userPool.userPoolArn],
    }));


    const confirmRegistrationFunction = new lambda.Function(this, 'ConfirmRegistrationFunction', {
      runtime: lambda.Runtime.DOTNET_8,
      handler: 'auth-service::tradingview.AuthService.src.ConfirmRegistrationFunction::Handler',
      code: lambda.Code.fromAsset('../auth-service/src/bin/Release/net8.0/publish'),
      timeout: cdk.Duration.seconds(30),
      environment: {
        STAGE: 'dev',
        USER_POOL_ID: userPool.userPoolId,
        CLIENT_ID: userPoolClient.userPoolClientId,
      },
    });
    confirmRegistrationFunction.addToRolePolicy(new iam.PolicyStatement({
      actions: ['cognito-idp:ConfirmSignUp'],
      resources: [userPool.userPoolArn],
    }));

    const cognitoAuthorizer = new authorizers.HttpUserPoolAuthorizer(
      'CognitoAuthorizer',
      userPool,
      {
        userPoolClients: [userPoolClient],
        identitySource: ['$request.header.Authorization'],
      },
    );
    const getUserFunction = new lambda.Function(this, 'GetUserFunction', {
      runtime: lambda.Runtime.DOTNET_8,
      handler: 'auth-service::tradingview.AuthService.src.GetUserFunction::Handler',
      code: lambda.Code.fromAsset('../auth-service/src/bin/Release/net8.0/publish'),
      environment: {
        USER_POOL_ID: userPool.userPoolId,
      },
    });


    // 🚀 2. Shared HTTP API Gateway
    const httpApi = new apigwv2.HttpApi(this, 'SharedHttpApi', {
      apiName: 'TradingViewApi',
      createDefaultStage: true,
      corsPreflight: {
        allowHeaders: ['Authorization', 'Content-Type'],
        allowMethods: [apigwv2.CorsHttpMethod.ANY],
        allowOrigins: ['*'],
      },
    });

    // 🚀 3. Integration: /auth/login → Lambda
    httpApi.addRoutes({
      path: '/auth/login',
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration('LoginIntegration', loginFunction),
    });
    httpApi.addRoutes({
      path: '/auth/register',
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration('RegisterIntegration', registerFunction),
    });
    httpApi.addRoutes({
      path: '/auth/confirm-registration',
      methods: [apigwv2.HttpMethod.POST],
      integration: new integrations.HttpLambdaIntegration('ConfirmRegistrationIntegration', confirmRegistrationFunction),
    });
    httpApi.addRoutes({
      path: '/auth/me',
      methods: [apigwv2.HttpMethod.GET],
      integration: new integrations.HttpLambdaIntegration('GetUserIntegration', getUserFunction),
      authorizer: cognitoAuthorizer
    });
  
    // 🚀 4. Output API endpoint
    new cdk.CfnOutput(this, 'ApiUrl', {
        value: httpApi.apiEndpoint,
        exportName: 'TradingViewApiUrl',
    });
  }
}
