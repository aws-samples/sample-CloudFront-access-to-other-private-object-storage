#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { Aspects } from 'aws-cdk-lib';
import { AwsSolutionsChecks } from 'cdk-nag';
import { TencentCosCloudFrontStack } from '../lib/stack';

const app = new cdk.App();

// 添加 AWS Solutions 安全检查
Aspects.of(app).add(new AwsSolutionsChecks());

// 从环境变量或命令行参数获取后缀，默认使用时间戳
const stackSuffix = process.env.STACK_SUFFIX || `${Date.now()}`;

// Lambda@Edge必须部署在us-east-1区域
new TencentCosCloudFrontStack(app, `TencentCosCloudFrontStack-${stackSuffix}`, {
  env: {
    region: 'us-east-1', // Lambda@Edge要求
    account: process.env.CDK_DEFAULT_ACCOUNT,
  },
  stackSuffix: stackSuffix,
  description: `Lambda@Edge function for Tencent COS signature parameters (${stackSuffix})`
});
