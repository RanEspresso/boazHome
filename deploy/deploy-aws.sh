#!/bin/bash
#
# AWS Deployment Script for Trial Issue Log API
#
# This script automates the deployment of:
# - RDS PostgreSQL instance
# - EC2 instance with security groups
# - Application setup and PM2 configuration
#
# Prerequisites:
# - AWS CLI installed and configured (aws configure)
# - jq installed for JSON parsing (brew install jq / apt-get install jq)
# - Valid AWS credentials with permissions for EC2, RDS, VPC
#
# Usage: ./deploy-aws.sh
#

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="trial-issues"
AWS_REGION="${AWS_REGION:-us-east-1}"
DEPLOY_METHOD="${DEPLOY_METHOD:-local}"  # 'local' or 'github'
GITHUB_REPO_URL="${GITHUB_REPO_URL:-}"  # Optional: only needed if DEPLOY_METHOD=github

# RDS Configuration
RDS_INSTANCE_ID="${PROJECT_NAME}-db"
RDS_INSTANCE_CLASS="db.t3.micro"
RDS_ENGINE="postgres"
RDS_ENGINE_VERSION=""  # Empty = use latest available version
RDS_ALLOCATED_STORAGE="20"
RDS_DB_NAME="trial_issues"
RDS_MASTER_USERNAME="postgres"
RDS_MASTER_PASSWORD=$(openssl rand -base64 16 | tr -d "=+/" | cut -c1-16)

# EC2 Configuration
EC2_INSTANCE_NAME="${PROJECT_NAME}-api"
EC2_INSTANCE_TYPE="t2.micro"
EC2_AMI_NAME="al2023-ami-2023.*-kernel-6.1-x86_64"  # Amazon Linux 2023
KEY_PAIR_NAME="${PROJECT_NAME}-keypair"

# Output file for credentials
OUTPUT_FILE="deployment-info.txt"

# Functions
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_prerequisites() {
    log_info "Checking prerequisites..."

    if ! command -v aws &> /dev/null; then
        log_error "AWS CLI not found. Please install: https://aws.amazon.com/cli/"
        exit 1
    fi

    if ! command -v jq &> /dev/null; then
        log_error "jq not found. Please install: brew install jq (macOS) or apt-get install jq (Linux)"
        exit 1
    fi

    if ! aws sts get-caller-identity &> /dev/null; then
        log_error "AWS credentials not configured. Run: aws configure"
        exit 1
    fi

    log_info "Prerequisites check passed ✓"
}

create_key_pair() {
    log_info "Creating EC2 key pair..."

    # Check if key pair already exists
    if aws ec2 describe-key-pairs --key-names "$KEY_PAIR_NAME" --region "$AWS_REGION" &> /dev/null; then
        log_warn "Key pair '$KEY_PAIR_NAME' already exists. Skipping creation."
        return 0
    fi

    # Create key pair and save to file
    aws ec2 create-key-pair \
        --key-name "$KEY_PAIR_NAME" \
        --region "$AWS_REGION" \
        --query 'KeyMaterial' \
        --output text > "${KEY_PAIR_NAME}.pem"

    chmod 400 "${KEY_PAIR_NAME}.pem"

    log_info "Key pair created and saved to ${KEY_PAIR_NAME}.pem ✓"
}

create_security_groups() {
    log_info "Creating security groups..."

    # Get default VPC ID
    VPC_ID=$(aws ec2 describe-vpcs \
        --region "$AWS_REGION" \
        --filters "Name=isDefault,Values=true" \
        --query 'Vpcs[0].VpcId' \
        --output text)

    if [ "$VPC_ID" == "None" ] || [ -z "$VPC_ID" ]; then
        log_error "No default VPC found. Please create a VPC first."
        exit 1
    fi

    log_info "Using VPC: $VPC_ID"

    # Create RDS security group
    RDS_SG_ID=$(aws ec2 create-security-group \
        --group-name "${PROJECT_NAME}-rds-sg" \
        --description "Security group for Trial Issues RDS" \
        --vpc-id "$VPC_ID" \
        --region "$AWS_REGION" \
        --query 'GroupId' \
        --output text 2>/dev/null || \
        aws ec2 describe-security-groups \
            --region "$AWS_REGION" \
            --filters "Name=group-name,Values=${PROJECT_NAME}-rds-sg" \
            --query 'SecurityGroups[0].GroupId' \
            --output text)

    log_info "RDS Security Group: $RDS_SG_ID"

    # Create EC2 security group
    EC2_SG_ID=$(aws ec2 create-security-group \
        --group-name "${PROJECT_NAME}-ec2-sg" \
        --description "Security group for Trial Issues EC2" \
        --vpc-id "$VPC_ID" \
        --region "$AWS_REGION" \
        --query 'GroupId' \
        --output text 2>/dev/null || \
        aws ec2 describe-security-groups \
            --region "$AWS_REGION" \
            --filters "Name=group-name,Values=${PROJECT_NAME}-ec2-sg" \
            --query 'SecurityGroups[0].GroupId' \
            --output text)

    log_info "EC2 Security Group: $EC2_SG_ID"

    # Get current public IP
    MY_IP=$(curl -s https://checkip.amazonaws.com)
    log_info "Your public IP: $MY_IP"

    # Configure EC2 security group rules
    log_info "Configuring EC2 security group rules..."

    # SSH access from your IP
    aws ec2 authorize-security-group-ingress \
        --group-id "$EC2_SG_ID" \
        --protocol tcp \
        --port 22 \
        --cidr "${MY_IP}/32" \
        --region "$AWS_REGION" 2>/dev/null || true

    # HTTP API access from anywhere
    aws ec2 authorize-security-group-ingress \
        --group-id "$EC2_SG_ID" \
        --protocol tcp \
        --port 3000 \
        --cidr "0.0.0.0/0" \
        --region "$AWS_REGION" 2>/dev/null || true

    # Configure RDS security group rules (allow from EC2)
    log_info "Configuring RDS security group rules..."

    aws ec2 authorize-security-group-ingress \
        --group-id "$RDS_SG_ID" \
        --protocol tcp \
        --port 5432 \
        --source-group "$EC2_SG_ID" \
        --region "$AWS_REGION" 2>/dev/null || true

    log_info "Security groups configured ✓"
}

create_rds_instance() {
    log_info "Creating RDS PostgreSQL instance..."
    log_info "This will take 5-10 minutes..."

    # Check if RDS instance already exists
    if aws rds describe-db-instances \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION" &> /dev/null; then
        log_warn "RDS instance '$RDS_INSTANCE_ID' already exists. Skipping creation."

        # Get endpoint
        RDS_ENDPOINT=$(aws rds describe-db-instances \
            --db-instance-identifier "$RDS_INSTANCE_ID" \
            --region "$AWS_REGION" \
            --query 'DBInstances[0].Endpoint.Address' \
            --output text)

        log_info "RDS Endpoint: $RDS_ENDPOINT"
        return 0
    fi

    # Create RDS instance
    if [ -n "$RDS_ENGINE_VERSION" ]; then
        # Use specific version if provided
        aws rds create-db-instance \
            --db-instance-identifier "$RDS_INSTANCE_ID" \
            --db-instance-class "$RDS_INSTANCE_CLASS" \
            --engine "$RDS_ENGINE" \
            --engine-version "$RDS_ENGINE_VERSION" \
            --master-username "$RDS_MASTER_USERNAME" \
            --master-user-password "$RDS_MASTER_PASSWORD" \
            --allocated-storage "$RDS_ALLOCATED_STORAGE" \
            --db-name "$RDS_DB_NAME" \
            --vpc-security-group-ids "$RDS_SG_ID" \
            --no-publicly-accessible \
            --backup-retention-period 1 \
            --no-multi-az \
            --region "$AWS_REGION" \
            --tags "Key=Project,Value=${PROJECT_NAME}" "Key=Environment,Value=production" \
            > /dev/null
    else
        # Use default/latest version
        aws rds create-db-instance \
            --db-instance-identifier "$RDS_INSTANCE_ID" \
            --db-instance-class "$RDS_INSTANCE_CLASS" \
            --engine "$RDS_ENGINE" \
            --master-username "$RDS_MASTER_USERNAME" \
            --master-user-password "$RDS_MASTER_PASSWORD" \
            --allocated-storage "$RDS_ALLOCATED_STORAGE" \
            --db-name "$RDS_DB_NAME" \
            --vpc-security-group-ids "$RDS_SG_ID" \
            --no-publicly-accessible \
            --backup-retention-period 1 \
            --no-multi-az \
            --region "$AWS_REGION" \
            --tags "Key=Project,Value=${PROJECT_NAME}" "Key=Environment,Value=production" \
            > /dev/null
    fi

    log_info "Waiting for RDS instance to be available..."

    aws rds wait db-instance-available \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION"

    # Get RDS endpoint
    RDS_ENDPOINT=$(aws rds describe-db-instances \
        --db-instance-identifier "$RDS_INSTANCE_ID" \
        --region "$AWS_REGION" \
        --query 'DBInstances[0].Endpoint.Address' \
        --output text)

    log_info "RDS instance created ✓"
    log_info "RDS Endpoint: $RDS_ENDPOINT"
}

create_ec2_instance() {
    log_info "Creating EC2 instance..."

    # Get latest Amazon Linux 2023 AMI
    AMI_ID=$(aws ec2 describe-images \
        --region "$AWS_REGION" \
        --owners amazon \
        --filters "Name=name,Values=$EC2_AMI_NAME" "Name=state,Values=available" \
        --query 'sort_by(Images, &CreationDate)[-1].ImageId' \
        --output text)

    if [ -z "$AMI_ID" ] || [ "$AMI_ID" == "None" ]; then
        log_error "Could not find Amazon Linux 2023 AMI"
        exit 1
    fi

    log_info "Using AMI: $AMI_ID"

    # Check if instance already exists
    EXISTING_INSTANCE=$(aws ec2 describe-instances \
        --region "$AWS_REGION" \
        --filters "Name=tag:Name,Values=${EC2_INSTANCE_NAME}" "Name=instance-state-name,Values=running,pending,stopped" \
        --query 'Reservations[0].Instances[0].InstanceId' \
        --output text 2>/dev/null)

    if [ "$EXISTING_INSTANCE" != "None" ] && [ -n "$EXISTING_INSTANCE" ]; then
        log_warn "EC2 instance already exists: $EXISTING_INSTANCE"
        INSTANCE_ID="$EXISTING_INSTANCE"
    else
        # Launch EC2 instance
        INSTANCE_ID=$(aws ec2 run-instances \
            --image-id "$AMI_ID" \
            --instance-type "$EC2_INSTANCE_TYPE" \
            --key-name "$KEY_PAIR_NAME" \
            --security-group-ids "$EC2_SG_ID" \
            --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=${EC2_INSTANCE_NAME}},{Key=Project,Value=${PROJECT_NAME}}]" \
            --region "$AWS_REGION" \
            --query 'Instances[0].InstanceId' \
            --output text)

        log_info "Instance ID: $INSTANCE_ID"
        log_info "Waiting for instance to be running..."

        aws ec2 wait instance-running \
            --instance-ids "$INSTANCE_ID" \
            --region "$AWS_REGION"
    fi

    # Get public IP
    EC2_PUBLIC_IP=$(aws ec2 describe-instances \
        --instance-ids "$INSTANCE_ID" \
        --region "$AWS_REGION" \
        --query 'Reservations[0].Instances[0].PublicIpAddress' \
        --output text)

    log_info "EC2 instance created ✓"
    log_info "Public IP: $EC2_PUBLIC_IP"

    # Wait for SSH to be ready
    log_info "Waiting for SSH to be ready (this may take 1-2 minutes)..."
    sleep 60
}

deploy_application() {
    log_info "Deploying application to EC2..."

    if [ "$DEPLOY_METHOD" == "local" ]; then
        deploy_from_local
    else
        deploy_from_github
    fi

    log_info "Application deployed ✓"
}

deploy_from_local() {
    log_info "Deploying from local machine..."

    # Get the directory where the script is located
    SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
    PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

    log_info "Project root: $PROJECT_ROOT"

    # Install Node.js on EC2
    log_info "Installing Node.js on EC2..."
    ssh -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" \
        "sudo dnf update -y && sudo dnf install nodejs -y"

    # Create directory structure on EC2
    log_info "Creating directory structure on EC2..."
    ssh -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" \
        "mkdir -p ~/espresso/server"

    # Copy server files to EC2 (excluding node_modules, .env, and other unnecessary files)
    log_info "Copying application files to EC2..."

    # Create a temporary directory with only necessary files
    TEMP_DIR=$(mktemp -d)
    log_info "Preparing files for transfer..."

    # Copy only source files (exclude node_modules, .env, logs, etc.)
    rsync -av \
        --exclude 'node_modules' \
        --exclude '.env' \
        --exclude '.env.*' \
        --exclude '*.log' \
        --exclude '.DS_Store' \
        --exclude 'coverage' \
        --exclude '.nyc_output' \
        "${PROJECT_ROOT}/server/" \
        "${TEMP_DIR}/"

    # Copy to EC2 using scp
    scp -r -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "${TEMP_DIR}/"* \
        "ec2-user@${EC2_PUBLIC_IP}:~/espresso/server/"

    # Cleanup temp directory
    rm -rf "${TEMP_DIR}"

    # Create .env file on EC2
    log_info "Creating .env file on EC2..."
    ssh -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" \
        "cat > ~/espresso/server/.env" << EOFENV
DB_HOST=${RDS_ENDPOINT}
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=${RDS_MASTER_PASSWORD}
NODE_ENV=production
PORT=3000
EOFENV

    # Install dependencies and start application
    log_info "Installing dependencies and starting application..."
    ssh -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" << 'EOFSSH'
cd ~/espresso/server

# Install dependencies
npm install --production

# Install PM2
sudo npm install -g pm2

# Start application
pm2 delete trial-issues-api 2>/dev/null || true
pm2 start src/index.js --name trial-issues-api

# Configure PM2 to start on boot
pm2 startup systemd -u ec2-user --hp /home/ec2-user
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user
pm2 save

echo "Application started successfully!"
EOFSSH
}

deploy_from_github() {
    log_info "Deploying from GitHub..."

    if [ -z "$GITHUB_REPO_URL" ]; then
        log_error "GITHUB_REPO_URL not set. Set DEPLOY_METHOD=local or provide GITHUB_REPO_URL"
        exit 1
    fi

    # Create deployment script
    cat > /tmp/setup-app.sh << 'EOFSCRIPT'
#!/bin/bash
set -e

# Update system
sudo dnf update -y

# Install Node.js and Git
sudo dnf install nodejs git -y

# Clone repository
cd ~
if [ ! -d "espresso" ]; then
    git clone GITHUB_REPO_URL_PLACEHOLDER
else
    cd espresso
    git pull
    cd ~
fi

# Install dependencies
cd espresso/server
npm install --production

# Create .env file
cat > .env << 'EOFENV'
DB_HOST=RDS_ENDPOINT_PLACEHOLDER
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=RDS_PASSWORD_PLACEHOLDER
NODE_ENV=production
PORT=3000
EOFENV

# Install PM2
sudo npm install -g pm2

# Start application
pm2 delete trial-issues-api 2>/dev/null || true
pm2 start src/index.js --name trial-issues-api

# Configure PM2 to start on boot
pm2 startup systemd -u ec2-user --hp /home/ec2-user
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user
pm2 save

echo "Application deployed successfully!"
EOFSCRIPT

    # Replace placeholders
    sed -i.bak "s|GITHUB_REPO_URL_PLACEHOLDER|$GITHUB_REPO_URL|g" /tmp/setup-app.sh
    sed -i.bak "s|RDS_ENDPOINT_PLACEHOLDER|$RDS_ENDPOINT|g" /tmp/setup-app.sh
    sed -i.bak "s|RDS_PASSWORD_PLACEHOLDER|$RDS_MASTER_PASSWORD|g" /tmp/setup-app.sh

    # Copy script to EC2
    log_info "Copying deployment script to EC2..."
    scp -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        /tmp/setup-app.sh \
        "ec2-user@${EC2_PUBLIC_IP}:/tmp/setup-app.sh"

    # Execute deployment script
    log_info "Executing deployment script on EC2..."
    ssh -i "${KEY_PAIR_NAME}.pem" \
        -o StrictHostKeyChecking=no \
        -o UserKnownHostsFile=/dev/null \
        "ec2-user@${EC2_PUBLIC_IP}" \
        "chmod +x /tmp/setup-app.sh && /tmp/setup-app.sh"
}

validate_deployment() {
    log_info "Validating deployment..."

    sleep 5  # Give app time to start

    HEALTH_CHECK_URL="http://${EC2_PUBLIC_IP}:3000/health"

    log_info "Testing health check endpoint: $HEALTH_CHECK_URL"

    RESPONSE=$(curl -s -w "\n%{http_code}" "$HEALTH_CHECK_URL" || echo "000")
    HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
    BODY=$(echo "$RESPONSE" | sed '$d')

    if [ "$HTTP_CODE" == "200" ]; then
        log_info "Health check passed ✓"
        echo "$BODY" | jq '.' 2>/dev/null || echo "$BODY"
    else
        log_error "Health check failed (HTTP $HTTP_CODE)"
        echo "$BODY"
        exit 1
    fi
}

save_deployment_info() {
    log_info "Saving deployment information..."

    cat > "$OUTPUT_FILE" << EOF
===========================================
Trial Issue Log API - Deployment Info
===========================================

Deployment Time: $(date)

AWS Region: $AWS_REGION

RDS PostgreSQL:
- Instance ID: $RDS_INSTANCE_ID
- Endpoint: $RDS_ENDPOINT
- Port: 5432
- Database: $RDS_DB_NAME
- Username: $RDS_MASTER_USERNAME
- Password: $RDS_MASTER_PASSWORD

EC2 Instance:
- Instance ID: $INSTANCE_ID
- Public IP: $EC2_PUBLIC_IP
- Key Pair: ${KEY_PAIR_NAME}.pem

Security Groups:
- RDS: $RDS_SG_ID
- EC2: $EC2_SG_ID

Access:
- SSH: ssh -i ${KEY_PAIR_NAME}.pem ec2-user@${EC2_PUBLIC_IP}
- Health Check: http://${EC2_PUBLIC_IP}:3000/health

GitHub Repository: $GITHUB_REPO_URL

===========================================
IMPORTANT: Keep this file secure!
It contains sensitive credentials.
===========================================
EOF

    chmod 600 "$OUTPUT_FILE"

    log_info "Deployment info saved to $OUTPUT_FILE ✓"
}

print_summary() {
    echo ""
    echo "=========================================="
    echo "  🎉 Deployment Complete!"
    echo "=========================================="
    echo ""
    echo "Health Check URL:"
    echo "  http://${EC2_PUBLIC_IP}:3000/health"
    echo ""
    echo "SSH Access:"
    echo "  ssh -i ${KEY_PAIR_NAME}.pem ec2-user@${EC2_PUBLIC_IP}"
    echo ""
    echo "Deployment Info:"
    echo "  Saved to: $OUTPUT_FILE"
    echo ""
    echo "Next Steps:"
    echo "  1. Test the health check URL in your browser"
    echo "  2. Share the URL with stakeholders"
    echo "  3. Monitor logs: ssh to EC2, then 'pm2 logs trial-issues-api'"
    echo ""
    echo "Cleanup (after 2 weeks):"
    echo "  ./deploy/teardown-aws.sh"
    echo ""
    echo "=========================================="
}

# Main execution
main() {
    log_info "Starting AWS deployment for Trial Issue Log API"
    log_info "Region: $AWS_REGION"

    check_prerequisites
    create_key_pair
    create_security_groups
    create_rds_instance
    create_ec2_instance
    deploy_application
    validate_deployment
    save_deployment_info
    print_summary
}

# Run main function
main
