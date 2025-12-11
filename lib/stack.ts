import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as iam from 'aws-cdk-lib/aws-iam';
import { NagSuppressions } from 'cdk-nag';
import { Construct } from 'constructs';

export interface TencentCosCloudFrontStackProps extends cdk.StackProps {
  readonly stackSuffix?: string;
}

export class TencentCosCloudFrontStack extends cdk.Stack {
  public readonly lambdaFunction: lambda.Function;

  constructor(scope: Construct, id: string, props?: TencentCosCloudFrontStackProps) {
    super(scope, id, props);

    const stackSuffix = props?.stackSuffix || 'default';

    // 创建Lambda@Edge执行角色
    const lambdaEdgeRole = new iam.Role(this, 'LambdaEdgeRole', {
      assumedBy: new iam.CompositePrincipal(
        new iam.ServicePrincipal('lambda.amazonaws.com'),
        new iam.ServicePrincipal('edgelambda.amazonaws.com')
      ),
      inlinePolicies: {
        CloudWatchLogsPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'logs:CreateLogGroup',
                'logs:CreateLogStream',
                'logs:PutLogEvents'
              ],
              resources: [
                `arn:aws:logs:*:${this.account}:log-group:/aws/lambda/*`,
                `arn:aws:logs:*:${this.account}:log-group:/aws/lambda/*:*`
              ]
            })
          ]
        })
      }
    });

    // 添加 cdk-nag 抑制规则
    NagSuppressions.addResourceSuppressions(lambdaEdgeRole, [
      {
        id: 'AwsSolutions-IAM5',
        reason: 'Lambda@Edge requires wildcard permissions for CloudWatch Logs across all regions'
      }
    ]);

    // 创建Lambda@Edge函数
    this.lambdaFunction = new lambda.Function(this, 'TencentCosPresignedUrlFunction', {
      runtime: lambda.Runtime.PYTHON_3_12, // 使用最新的 Python 运行时
      handler: 'index.lambda_handler',
      role: lambdaEdgeRole,
      code: lambda.Code.fromInline(`
import json
import hmac
import hashlib
import urllib.parse
from datetime import datetime, timedelta

def lambda_handler(event, context):
    try:
        request = event['Records'][0]['cf']['request']
        
        # 腾讯云COS配置 - 请在部署后手动替换这些占位符
        SECRET_ID = 'REPLACE_WITH_YOUR_TENCENT_SECRET_ID'
        SECRET_KEY = 'REPLACE_WITH_YOUR_TENCENT_SECRET_KEY'
        BUCKET = 'REPLACE_WITH_YOUR_COS_BUCKET'
        REGION = 'REPLACE_WITH_YOUR_COS_REGION'  # 例如: ap-beijing
        
        # 检查是否还是占位符
        if SECRET_ID.startswith('REPLACE_WITH_') or SECRET_KEY.startswith('REPLACE_WITH_'):
            print("Warning: Please replace the placeholder values with actual credentials")
            return request
        
        # 获取原始请求的URI
        uri = request['uri']
        
        # 生成腾讯云COS签名参数
        auth_params = generate_cos_auth_params(
            SECRET_ID, SECRET_KEY, uri
        )
        
        # 将签名参数添加到查询字符串
        if request.get('querystring'):
            request['querystring'] = request['querystring'] + '&' + auth_params
        else:
            request['querystring'] = auth_params
        
        return request
        
    except Exception as e:
        print(f"Error in lambda_handler: {str(e)}")
        return request

def generate_cos_auth_params(secret_id, secret_key, object_key, expires=3600):
    """生成腾讯云COS签名参数"""
    
    # 移除开头的斜杠
    if object_key.startswith('/'):
        object_key = object_key[1:]
    
    # 当前时间和过期时间
    now = datetime.utcnow()
    expire_time = now + timedelta(seconds=expires)
    
    # 时间戳
    start_timestamp = int(now.timestamp())
    end_timestamp = int(expire_time.timestamp())
    
    # 构建签名
    key_time = f"{start_timestamp};{end_timestamp}"
    
    # SignKey
    sign_key = hmac.new(
        secret_key.encode('utf-8'),
        key_time.encode('utf-8'),
        hashlib.sha1
    ).hexdigest()
    
    # HttpString
    http_method = 'GET'
    http_uri = '/' + object_key
    http_parameters = ''
    http_headers = ''
    
    http_string = f"{http_method.lower()}\\n{http_uri}\\n{http_parameters}\\n{http_headers}\\n"
    
    # StringToSign
    string_to_sign = f"sha1\\n{key_time}\\n{hashlib.sha1(http_string.encode('utf-8')).hexdigest()}\\n"
    
    # Signature
    signature = hmac.new(
        sign_key.encode('utf-8'),
        string_to_sign.encode('utf-8'),
        hashlib.sha1
    ).hexdigest()
    
    # 构建授权参数字符串
    authorization = (
        f"q-sign-algorithm=sha1&"
        f"q-ak={secret_id}&"
        f"q-sign-time={key_time}&"
        f"q-key-time={key_time}&"
        f"q-header-list=&"
        f"q-url-param-list=&"
        f"q-signature={signature}"
    )
    
    return authorization
      `),
      timeout: cdk.Duration.seconds(30),
      memorySize: 128,
      description: `Lambda@Edge function for Tencent COS signature parameters (${stackSuffix})`
    });

    // 添加 Lambda 函数的 cdk-nag 抑制规则
    NagSuppressions.addResourceSuppressions(this.lambdaFunction, [
      {
        id: 'AwsSolutions-L1',
        reason: 'Lambda@Edge has specific runtime version requirements for edge locations'
      }
    ]);

    // 输出Lambda函数ARN，用于CloudFront配置 - 使用唯一的Export名称
    new cdk.CfnOutput(this, 'LambdaFunctionArn', {
      value: this.lambdaFunction.functionArn,
      description: 'Lambda@Edge Function ARN for CloudFront association',
      exportName: `TencentCosLambdaArn-${stackSuffix}`
    });

    // 输出Lambda函数版本ARN（CloudFront需要特定版本）- 使用唯一的Export名称
    const version = this.lambdaFunction.currentVersion;
    new cdk.CfnOutput(this, 'LambdaFunctionVersionArn', {
      value: version.functionArn,
      description: 'Lambda@Edge Function Version ARN for CloudFront association',
      exportName: `TencentCosLambdaVersionArn-${stackSuffix}`
    });

    // 输出需要替换的占位符信息
    new cdk.CfnOutput(this, 'PlaceholderInstructions', {
      value: 'Please replace placeholders in Lambda function code after deployment',
      description: 'Manual configuration required: Replace REPLACE_WITH_YOUR_* placeholders'
    });

    // 输出Stack后缀信息
    new cdk.CfnOutput(this, 'StackSuffix', {
      value: stackSuffix,
      description: 'Stack suffix used for unique naming'
    });
  }
}
