# AWS Deployment Plan - Trial Issue Log API

**Project**: Trial Issue Log API - Milestone 1
**Target Environment**: AWS Free Tier (EC2 t2.micro + RDS db.t3.micro)
**Estimated Time**: 45-60 minutes
**Service Lifetime**: 2 weeks before account deletion

---

## Pre-Deployment Checklist

### Required Before Starting

- [ ] AWS account created and verified
- [ ] AWS CLI installed locally (optional but recommended)
- [ ] GitHub repository accessible (for cloning code to EC2)
- [ ] SSH client available (Terminal on macOS/Linux, PuTTY on Windows)
- [ ] Strong password generated for RDS (save securely)
- [ ] AWS region selected (recommend: `us-east-1` for free tier)

### Repository Preparation

- [ ] Code committed to GitHub (✅ DONE - commit `4fd2dfe`)
- [ ] .env file excluded from repository (✅ DONE - in .gitignore)
- [ ] README.md contains deployment instructions (✅ DONE)
- [ ] Health check endpoint tested locally (✅ DONE)

---

## Phase 1: RDS PostgreSQL Database Setup

**Estimated Time**: 15-20 minutes (RDS takes 5-10 min to provision)

### Step 1.1: Create RDS PostgreSQL Instance

1. Navigate to **AWS Console** → **RDS** → **Databases**
2. Click **"Create database"**

**Configuration Settings**:
```
Engine options:
├─ Engine type: PostgreSQL
├─ Engine version: PostgreSQL 14.x (or latest 14.x)
└─ Templates: Free tier

Settings:
├─ DB instance identifier: trial-issues-db
├─ Master username: postgres
└─ Master password: [GENERATE STRONG PASSWORD - SAVE IT!]

Instance configuration:
├─ DB instance class: db.t3.micro (Free tier eligible)
└─ Storage: 20 GiB gp2 (default)

Storage autoscaling:
└─ DISABLE (not needed for 2-week pilot)

Connectivity:
├─ VPC: Default VPC
├─ Subnet group: default
├─ Public access: NO (only EC2 should access)
└─ VPC security group: Create new (trial-issues-rds-sg)

Database authentication:
└─ Password authentication

Additional configuration:
├─ Initial database name: trial_issues
├─ Backup retention period: 1 day (minimum)
├─ Encryption: DISABLE (not needed for pilot)
└─ Delete protection: DISABLE (account deleted in 2 weeks anyway)
```

3. Click **"Create database"**
4. Wait 5-10 minutes for status to change to **"Available"**

**📋 Save These Values**:
```
RDS Endpoint: trial-issues-db.xxxxxx.us-east-1.rds.amazonaws.com
RDS Port: 5432
Database Name: trial_issues
Master Username: postgres
Master Password: [YOUR_SECURE_PASSWORD]
```

### Step 1.2: Configure RDS Security Group

**Wait until EC2 instance is created first** (we need EC2 security group ID)

*This step will be completed in Phase 3 after EC2 is running*

---

## Phase 2: EC2 Instance Setup

**Estimated Time**: 10-15 minutes

### Step 2.1: Create SSH Key Pair

1. Navigate to **AWS Console** → **EC2** → **Key Pairs**
2. Click **"Create key pair"**

```
Key pair settings:
├─ Name: trial-issues-keypair
├─ Key pair type: RSA
└─ Private key file format: .pem (for macOS/Linux) or .ppk (for Windows/PuTTY)
```

3. Download the `.pem` file
4. **IMPORTANT**: Save this file securely - you cannot download it again!

**Secure the Key Pair** (macOS/Linux):
```bash
chmod 400 ~/Downloads/trial-issues-keypair.pem
mv ~/Downloads/trial-issues-keypair.pem ~/.ssh/
```

### Step 2.2: Launch EC2 Instance

1. Navigate to **AWS Console** → **EC2** → **Instances**
2. Click **"Launch instances"**

**Configuration Settings**:
```
Name: trial-issues-api

Application and OS Images (AMI):
├─ Quick Start: Amazon Linux
└─ Amazon Linux 2023 AMI (Free tier eligible)

Instance type:
└─ t2.micro (Free tier eligible)

Key pair:
└─ Select: trial-issues-keypair

Network settings:
├─ VPC: Default VPC
├─ Subnet: No preference (default)
├─ Auto-assign public IP: Enable
└─ Firewall (security groups): Create security group
    ├─ Security group name: trial-issues-ec2-sg
    └─ Rules:
        ├─ SSH (22) - Source: My IP (your current IP)
        └─ Custom TCP (3000) - Source: 0.0.0.0/0 (anywhere)

Storage:
└─ 8 GiB gp2 (default, sufficient)
```

3. Click **"Launch instance"**
4. Wait 1-2 minutes for instance state to show **"Running"**

**📋 Save These Values**:
```
EC2 Instance ID: i-xxxxxxxxxxxxx
EC2 Public IP: xx.xx.xx.xx
EC2 Security Group ID: sg-xxxxxxxxxxxxx
```

---

## Phase 3: Network Configuration

**Estimated Time**: 5 minutes

### Step 3.1: Update RDS Security Group

1. Navigate to **AWS Console** → **RDS** → **Databases** → **trial-issues-db**
2. Click **Connectivity & security** tab
3. Click the **VPC security group** link (e.g., `trial-issues-rds-sg`)
4. Select **Inbound rules** tab → Click **"Edit inbound rules"**
5. Click **"Add rule"**

```
New Inbound Rule:
├─ Type: PostgreSQL
├─ Protocol: TCP
├─ Port: 5432
├─ Source: Custom → [EC2-SECURITY-GROUP-ID] (sg-xxxxxxxxxxxxx from Phase 2)
└─ Description: Allow EC2 to connect to RDS
```

6. Click **"Save rules"**

### Step 3.2: Verify Security Groups

**RDS Security Group (trial-issues-rds-sg)**:
- ✅ Inbound: PostgreSQL (5432) from EC2 security group

**EC2 Security Group (trial-issues-ec2-sg)**:
- ✅ Inbound: SSH (22) from your IP
- ✅ Inbound: Custom TCP (3000) from 0.0.0.0/0

---

## Phase 4: Application Deployment

**Estimated Time**: 15-20 minutes

### Step 4.1: Connect to EC2 Instance

**macOS/Linux**:
```bash
ssh -i ~/.ssh/trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
```

**Windows (PuTTY)**:
1. Open PuTTY
2. Host Name: `ec2-user@[EC2-PUBLIC-IP]`
3. Connection → SSH → Auth → Browse to `.ppk` file
4. Click "Open"

**First Connection**:
- Answer "yes" to SSH fingerprint prompt

### Step 4.2: Install Node.js LTS

```bash
# Update system packages
sudo dnf update -y

# Install Node.js (Amazon Linux 2023 includes Node.js 18 LTS)
sudo dnf install nodejs -y

# Verify installation
node --version  # Should show v18.x.x or v20.x.x
npm --version   # Should show 9.x.x or 10.x.x
```

### Step 4.3: Install Git (if not already installed)

```bash
sudo dnf install git -y
git --version
```

### Step 4.4: Clone Repository

```bash
# Navigate to home directory
cd ~

# Clone repository (replace with your GitHub URL)
git clone https://github.com/YOUR_USERNAME/espresso.git

# Navigate to server directory
cd espresso/server

# Verify files exist
ls -la
```

**Expected Output**:
```
.env.example
package.json
src/
  ├── app.js
  ├── index.js
  ├── config/
  ├── middleware/
  └── routes/
```

### Step 4.5: Install Dependencies

```bash
# Install production dependencies only
npm install --production

# Verify installation
ls node_modules/  # Should see express, pg, dotenv
```

### Step 4.6: Configure Environment Variables

```bash
# Copy example env file
cp .env.example .env

# Edit with RDS credentials
nano .env
```

**Update .env with RDS values** (from Phase 1):
```
DB_HOST=trial-issues-db.xxxxxx.us-east-1.rds.amazonaws.com
DB_PORT=5432
DB_NAME=trial_issues
DB_USER=postgres
DB_PASSWORD=[YOUR_RDS_PASSWORD]
NODE_ENV=production
PORT=3000
```

**Save and exit**: `Ctrl+O`, `Enter`, `Ctrl+X`

### Step 4.7: Test Application Manually

```bash
# Start application (foreground test)
node src/index.js
```

**Expected Output**:
```
Server running on port 3000 in production mode
Health check available at http://localhost:3000/health
```

**Test from another terminal** (or use another SSH session):
```bash
curl http://localhost:3000/health
```

**Expected Response**:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-08T10:30:00.000Z",
  "database": "connected"
}
```

**If successful**: Press `Ctrl+C` to stop the server, proceed to PM2 setup
**If connection error**: Check RDS endpoint, security group, credentials

---

## Phase 5: Process Manager Setup (PM2)

**Estimated Time**: 5-10 minutes

### Step 5.1: Install PM2

```bash
sudo npm install -g pm2
pm2 --version  # Verify installation
```

### Step 5.2: Start Application with PM2

```bash
# Make sure you're in the server directory
cd ~/espresso/server

# Start application
pm2 start src/index.js --name trial-issues-api

# Check status
pm2 status
```

**Expected Output**:
```
┌─────┬──────────────────────┬─────────┬────────┬─────────┬────────┬
│ id  │ name                 │ status  │ memory │ uptime  │ cpu    │
├─────┼──────────────────────┼─────────┼────────┼─────────┼────────┼
│ 0   │ trial-issues-api     │ online  │ 45 MB  │ 2s      │ 0.1%   │
└─────┴──────────────────────┴─────────┴────────┴─────────┴────────┴
```

### Step 5.3: Configure Auto-Start on Reboot

```bash
# Generate startup script
pm2 startup

# Copy the command from output and run it
# Example output (run this command):
# sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u ec2-user --hp /home/ec2-user

# Save PM2 process list
pm2 save
```

### Step 5.4: Verify PM2 Logs

```bash
pm2 logs trial-issues-api --lines 20
```

**Expected Output**:
```
0|trial-issues-api  | Server running on port 3000 in production mode
0|trial-issues-api  | Health check available at http://localhost:3000/health
```

---

## Phase 6: Validation & Testing

**Estimated Time**: 5-10 minutes

### Step 6.1: Test Health Check Endpoint (External Access)

**From your local machine** (not SSH session):
```bash
curl http://[EC2-PUBLIC-IP]:3000/health
```

**Or open in browser**:
```
http://[EC2-PUBLIC-IP]:3000/health
```

**Expected Response**:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-08T10:30:00.000Z",
  "database": "connected"
}
```

### Step 6.2: Test Application Restart After EC2 Reboot

```bash
# SSH to EC2 instance
ssh -i ~/.ssh/trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]

# Reboot instance
sudo reboot
```

**Wait 2-3 minutes**, then:
```bash
# SSH back in
ssh -i ~/.ssh/trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]

# Check PM2 status
pm2 status

# Test health check again
curl http://localhost:3000/health
```

**Expected**: PM2 should automatically restart the application

### Step 6.3: Monitor Application

```bash
# View real-time logs
pm2 logs trial-issues-api

# View application metrics
pm2 monit

# View detailed info
pm2 info trial-issues-api
```

---

## Post-Deployment Checklist

### ✅ Success Criteria

- [ ] RDS PostgreSQL instance running and accessible
- [ ] EC2 instance running with application deployed
- [ ] Security groups configured correctly (EC2 → RDS connectivity)
- [ ] Node.js LTS installed on EC2
- [ ] Application code cloned from GitHub
- [ ] Dependencies installed (`node_modules/` exists)
- [ ] Environment variables configured with RDS credentials
- [ ] Manual test successful (`node src/index.js` works)
- [ ] PM2 installed and application running
- [ ] PM2 auto-start configured
- [ ] Health check returns HTTP 200 from external access
- [ ] Application survives EC2 reboot

### 📋 Save These URLs

```
Health Check Endpoint (Public): http://[EC2-PUBLIC-IP]:3000/health
SSH Access: ssh -i ~/.ssh/trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
RDS Endpoint: trial-issues-db.xxxxxx.us-east-1.rds.amazonaws.com
```

---

## Troubleshooting Guide

### Issue 1: Health Check Returns HTTP 503 (Database Connection Failed)

**Symptoms**:
```json
{"status":"error","message":"Database connection failed","code":"DATABASE_ERROR"}
```

**Diagnosis**:
1. Check RDS security group allows EC2 security group on port 5432
2. Verify .env file has correct RDS endpoint
3. Verify RDS password matches
4. Check RDS status is "Available"

**Fix**:
```bash
# Test database connection manually
cd ~/espresso/server
node -e "const { Pool } = require('pg'); require('dotenv').config(); const pool = new Pool({ host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME, user: process.env.DB_USER, password: process.env.DB_PASSWORD }); pool.query('SELECT 1').then(() => console.log('Connected')).catch(err => console.error(err));"
```

### Issue 2: Cannot SSH to EC2 Instance

**Symptoms**: "Connection refused" or "Connection timeout"

**Diagnosis**:
1. EC2 security group allows SSH (port 22) from your IP
2. Your IP may have changed (check current IP: `curl ifconfig.me`)
3. Key pair permissions incorrect

**Fix**:
```bash
# Update security group with new IP
# AWS Console → EC2 → Security Groups → trial-issues-ec2-sg → Edit inbound rules

# Fix key permissions (macOS/Linux)
chmod 400 ~/.ssh/trial-issues-keypair.pem
```

### Issue 3: Application Not Starting with PM2

**Symptoms**: PM2 status shows "errored" or "stopped"

**Diagnosis**:
```bash
# Check PM2 logs
pm2 logs trial-issues-api --lines 50

# Check environment variables
pm2 show trial-issues-api
```

**Fix**:
```bash
# Restart application
pm2 restart trial-issues-api

# If still failing, delete and recreate
pm2 delete trial-issues-api
pm2 start src/index.js --name trial-issues-api
pm2 save
```

### Issue 4: Port 3000 Not Accessible Externally

**Symptoms**: `curl` works on EC2 but not from local machine

**Diagnosis**:
- EC2 security group doesn't allow port 3000

**Fix**:
```
AWS Console → EC2 → Security Groups → trial-issues-ec2-sg
→ Edit inbound rules → Add rule:
  Type: Custom TCP
  Port: 3000
  Source: 0.0.0.0/0
```

### Issue 5: PM2 Not Starting After Reboot

**Symptoms**: After reboot, `pm2 status` shows empty list

**Diagnosis**:
```bash
# Check PM2 startup configuration
pm2 startup
```

**Fix**:
```bash
# Reconfigure startup
pm2 startup
# Copy and run the command it outputs

# Restart app and save
pm2 start src/index.js --name trial-issues-api
pm2 save
```

---

## Cost Estimation

**Monthly Costs** (AWS Free Tier):

| Service | Instance Type | Free Tier | Cost (if exceeds) |
|---------|--------------|-----------|-------------------|
| EC2 | t2.micro | 750 hours/month FREE | $0.0116/hour after |
| RDS | db.t3.micro | 750 hours/month FREE | $0.017/hour after |
| Storage | 20 GB gp2 | 20 GB FREE | $0.10/GB/month after |
| Data Transfer | Outbound | 1 GB FREE/month | $0.09/GB after |

**2-Week Pilot Estimate**: $0 (within free tier limits)
**Account Deletion**: After 2 weeks, all resources deleted

---

## Deployment Timeline

```
Phase 1 (RDS):           [████████████████] 15-20 min
Phase 2 (EC2):           [████████████] 10-15 min
Phase 3 (Network):       [████] 5 min
Phase 4 (App Deploy):    [████████████████] 15-20 min
Phase 5 (PM2):           [████████] 5-10 min
Phase 6 (Validation):    [████████] 5-10 min
────────────────────────────────────────────
Total:                   55-80 minutes
```

**Recommended Approach**: Follow phases sequentially, don't skip validation steps

---

## Next Steps After Deployment

1. **Share Public URL**: Send `http://[EC2-PUBLIC-IP]:3000/health` to stakeholders
2. **Monitor Application**: Check PM2 logs daily for errors
3. **Test Locally**: Continue local development, deploy updates as needed
4. **Milestone 2**: Add CRUD operations for issues table
5. **Cleanup**: After 2 weeks, delete AWS account (all resources removed)

---

## Emergency Contacts & Resources

- **AWS Support**: https://console.aws.amazon.com/support/
- **Documentation**: See `README.md` in repository root
- **Troubleshooting**: See sections above
- **GitHub Repository**: [YOUR_REPO_URL]

---

**Document Version**: 1.0
**Last Updated**: 2026-01-08
**Deployment Status**: Ready for execution
