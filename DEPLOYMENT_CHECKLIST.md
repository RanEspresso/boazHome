# AWS Deployment Checklist - Quick Reference

**Total Time**: 55-80 minutes
**Service Lifetime**: 2 weeks

---

## ☑️ Pre-Deployment (5 min)

- [ ] AWS account created and verified
- [ ] Strong RDS password generated and saved
- [ ] GitHub repository pushed (commit `4fd2dfe`)
- [ ] SSH client ready
- [ ] AWS region selected: `us-east-1`

---

## ☑️ Phase 1: RDS PostgreSQL (15-20 min)

- [ ] **Create RDS Instance**
  - Engine: PostgreSQL 14.x
  - Template: Free tier
  - Instance: `trial-issues-db`
  - Class: `db.t3.micro`
  - Username: `postgres`
  - Password: [SAVE SECURELY]
  - Database name: `trial_issues`
  - Public access: NO
  - Security group: `trial-issues-rds-sg`
  - Backup: 1 day
  - Delete protection: DISABLE

- [ ] **Wait for RDS status: "Available"** (5-10 minutes)

- [ ] **Save RDS Details**:
  ```
  Endpoint: ___________________________________
  Port: 5432
  Database: trial_issues
  Username: postgres
  Password: ___________________________________
  ```

---

## ☑️ Phase 2: EC2 Instance (10-15 min)

- [ ] **Create Key Pair**
  - Name: `trial-issues-keypair`
  - Type: RSA, .pem format
  - Downloaded and secured: `chmod 400 ~/.ssh/trial-issues-keypair.pem`

- [ ] **Launch EC2 Instance**
  - Name: `trial-issues-api`
  - AMI: Amazon Linux 2023
  - Instance type: `t2.micro`
  - Key pair: `trial-issues-keypair`
  - Public IP: Enable
  - Security group: `trial-issues-ec2-sg`
    - SSH (22): Your IP
    - Custom TCP (3000): 0.0.0.0/0
  - Storage: 8 GB gp2

- [ ] **Wait for EC2 status: "Running"** (1-2 minutes)

- [ ] **Save EC2 Details**:
  ```
  Instance ID: ___________________________________
  Public IP: ___________________________________
  Security Group ID: ___________________________________
  ```

---

## ☑️ Phase 3: Network Config (5 min)

- [ ] **Update RDS Security Group**
  - Go to RDS → trial-issues-db → Security group
  - Add inbound rule:
    - Type: PostgreSQL (5432)
    - Source: EC2 security group ID (from above)
    - Description: "Allow EC2 to connect to RDS"

- [ ] **Verify Security Groups**:
  - RDS: ✅ Port 5432 from EC2 SG
  - EC2: ✅ Port 22 from your IP
  - EC2: ✅ Port 3000 from 0.0.0.0/0

---

## ☑️ Phase 4: App Deployment (15-20 min)

- [ ] **Connect to EC2**:
  ```bash
  ssh -i ~/.ssh/trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
  ```

- [ ] **Install Node.js**:
  ```bash
  sudo dnf update -y
  sudo dnf install nodejs git -y
  node --version  # Verify v18+ or v20+
  ```

- [ ] **Clone Repository**:
  ```bash
  cd ~
  git clone https://github.com/YOUR_USERNAME/espresso.git
  cd espresso/server
  ```

- [ ] **Install Dependencies**:
  ```bash
  npm install --production
  ```

- [ ] **Configure Environment**:
  ```bash
  cp .env.example .env
  nano .env
  ```
  Update with RDS values:
  ```
  DB_HOST=[RDS-ENDPOINT]
  DB_PORT=5432
  DB_NAME=trial_issues
  DB_USER=postgres
  DB_PASSWORD=[RDS-PASSWORD]
  NODE_ENV=production
  PORT=3000
  ```

- [ ] **Test Manually**:
  ```bash
  node src/index.js
  # In another terminal:
  curl http://localhost:3000/health
  # Should return: {"status":"healthy","database":"connected"}
  # Ctrl+C to stop
  ```

---

## ☑️ Phase 5: PM2 Setup (5-10 min)

- [ ] **Install PM2**:
  ```bash
  sudo npm install -g pm2
  ```

- [ ] **Start Application**:
  ```bash
  pm2 start src/index.js --name trial-issues-api
  pm2 status  # Should show "online"
  ```

- [ ] **Configure Auto-Start**:
  ```bash
  pm2 startup
  # Copy and run the command it outputs
  pm2 save
  ```

- [ ] **Verify Logs**:
  ```bash
  pm2 logs trial-issues-api --lines 20
  # Should show: "Server running on port 3000..."
  ```

---

## ☑️ Phase 6: Validation (5-10 min)

- [ ] **Test External Access** (from your local machine):
  ```bash
  curl http://[EC2-PUBLIC-IP]:3000/health
  ```
  Or open in browser: `http://[EC2-PUBLIC-IP]:3000/health`

  Expected:
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-01-08T...",
    "database": "connected"
  }
  ```

- [ ] **Test Reboot Persistence**:
  ```bash
  # SSH to EC2
  sudo reboot
  # Wait 2-3 minutes, reconnect
  pm2 status  # Should show "online"
  curl http://localhost:3000/health  # Should return healthy
  ```

- [ ] **Monitor Application**:
  ```bash
  pm2 logs trial-issues-api  # Real-time logs
  pm2 monit  # Resource usage
  ```

---

## ✅ Final Verification

### Deployment Complete When:

- [X] RDS PostgreSQL running and accessible
- [X] EC2 instance running
- [X] Application deployed and dependencies installed
- [X] Environment variables configured
- [X] PM2 running application
- [X] Health check returns 200 from external access
- [X] Application survives EC2 reboot

### Save These:

```
Public URL: http://[EC2-PUBLIC-IP]:3000/health
SSH Command: ssh -i ~/.ssh/trial-issues-keypair.pem ec2-user@[EC2-PUBLIC-IP]
```

---

## 🚨 Common Issues

| Issue | Quick Fix |
|-------|-----------|
| HTTP 503 (DB connection) | Check RDS security group allows EC2 SG on port 5432 |
| Can't SSH | Update EC2 security group with current IP |
| PM2 shows "errored" | Check logs: `pm2 logs trial-issues-api` |
| Port 3000 not accessible | Add EC2 inbound rule: Custom TCP 3000 from 0.0.0.0/0 |
| PM2 not starting after reboot | Run `pm2 startup`, copy command, then `pm2 save` |

---

## 📋 Post-Deployment

- [ ] Share public URL with stakeholders
- [ ] Test from different devices/networks
- [ ] Check PM2 logs for any errors
- [ ] Document actual RDS endpoint and EC2 IP
- [ ] Commit DEPLOYMENT_PLAN.md with actual values (in comments)

---

## ⏰ Timeline

```
Pre-Deployment:    5 min
RDS Setup:        20 min (includes 10 min wait)
EC2 Setup:        15 min
Network Config:    5 min
App Deployment:   20 min
PM2 Setup:        10 min
Validation:       10 min
────────────────────────
Total:            85 min (max)
```

**First-time deployment**: Plan for 80-90 minutes
**Subsequent deployments**: 30-40 minutes (skip RDS/EC2 creation)

---

**Status**: Ready for deployment ✅
**Last Updated**: 2026-01-08
