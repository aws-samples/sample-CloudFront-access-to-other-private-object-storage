#!/bin/bash

# 自定义部署脚本 - 允许指定后缀名称

if [ -z "$1" ]; then
    echo "❌ 错误: 请提供Stack后缀名称"
    echo "用法: $0 <suffix-name>"
    echo "示例: $0 prod"
    echo "示例: $0 test"
    echo "示例: $0 dev"
    exit 1
fi

STACK_SUFFIX=$1

echo "🚀 开始部署 Tencent COS CloudFront Lambda@Edge..."
echo "📝 使用后缀: $STACK_SUFFIX"

export STACK_SUFFIX

# 安装依赖
echo "📦 安装依赖..."
npm install

# 编译TypeScript
echo "🔨 编译TypeScript..."
npm run build

# 部署CDK
echo "☁️  部署到AWS..."
npm run deploy

echo "🎉 部署完成!"
echo ""
echo "📋 Stack信息:"
echo "   Stack名称: TencentCosCloudFrontStack-$STACK_SUFFIX"
echo "   Export名称: TencentCosLambdaArn-$STACK_SUFFIX"
echo "   Export名称: TencentCosLambdaVersionArn-$STACK_SUFFIX"
echo ""
echo "⚠️  重要: 部署后需要手动配置Lambda函数"
echo ""
echo "📋 手动配置步骤:"
echo "1. 打开AWS Lambda控制台 (us-east-1区域)"
echo "2. 找到Lambda函数 (包含后缀: $STACK_SUFFIX)"
echo "3. 替换代码中的占位符"
echo "4. 发布新版本用于CloudFront关联"
echo ""
echo "🔧 CloudFront配置:"
echo "   Origin Domain: your-bucket.cos.your-region.myqcloud.com"
echo "   Lambda@Edge: origin-request"
echo "   使用Lambda函数的版本ARN"
