import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as path from 'path';
import * as fs from 'fs';

interface FrontendStackProps extends cdk.StackProps {
//   apiUrl: cdk.CfnOutput;
}

export class FrontendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: FrontendStackProps) {
    super(scope, id, props);

    const siteBucket = new s3.Bucket(this, 'FrontendBucket', {
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'index.html',
      publicReadAccess: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const distribution = new cloudfront.Distribution(this, 'FrontendDistribution', {
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: new origins.S3Origin(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
      },
    });

    // Inject config.json
    const frontendDir = path.join(__dirname, '../../front-end');
    const distDir = path.join(frontendDir, 'dist');
    const configFile = path.join(distDir, 'config.json');

    const apiUrl = cdk.Fn.importValue('TradingViewApiUrl');
    console.log(`🧩 Injecting API URL: ${apiUrl}`);

    if (fs.existsSync(distDir)) {
      fs.writeFileSync(configFile, JSON.stringify({ apiUrl }, null, 2));
    }

    new s3deploy.BucketDeployment(this, 'DeployFrontend', {
        sources: [
            // Toàn bộ dist folder build sẵn
            s3deploy.Source.asset(distDir),

            // File config.json được sinh ra lúc deploy
            s3deploy.Source.data(
            'config.json',
            JSON.stringify({ apiUrl: apiUrl }) // giá trị là CloudFormation Token
            ),
        ],
        destinationBucket: siteBucket,
        distribution,
        distributionPaths: ['/*'],
    });

    new cdk.CfnOutput(this, 'FrontendUrl', {
      value: distribution.distributionDomainName,
    });
  }
}
