#!/bin/bash

# 部署脚本 - Tencent COS CloudFront Lambda@Edge V4 (自动生成后缀)

echo "🚀 开始部署 Tencent COS CloudFront Lambda@Edge..."

# 获取或生成唯一后缀
if [ -z "$STACK_SUFFIX" ]; then
    STACK_SUFFIX=$(date +%Y%m%d-%H%M%S)
    echo "📝 使用自动生成的后缀: $STACK_SUFFIX"
else
    echo "📝 使用指定的后缀: $STACK_SUFFIX"
fi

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
echo "3. 在代码编辑器中替换占位符:"
echo "   - REPLACE_WITH_YOUR_TENCENT_SECRET_ID → 您的腾讯云SecretId"
echo "   - REPLACE_WITH_YOUR_TENCENT_SECRET_KEY → 您的腾讯云SecretKey"
echo "   - REPLACE_WITH_YOUR_COS_BUCKET → 您的COS存储桶名称"
echo "   - REPLACE_WITH_YOUR_COS_REGION → 您的COS区域 (如: ap-beijing)"
echo "4. 点击 Deploy 保存更改"
echo "5. 发布新版本用于CloudFront关联"
echo ""
echo "🔧 CloudFront配置:"
echo "   Origin Domain: your-bucket.cos.your-region.myqcloud.com"
echo "   Lambda@Edge: origin-request"
echo "   使用Lambda函数的版本ARN (不是 \$LATEST)"
