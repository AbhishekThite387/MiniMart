# 🛒 MiniMart

\<h2 align="center">Cloud & DevOps — Two-Tier E-Commerce Application on AWS\</h2>

\<p align="center">
A containerized Node.js application with automated CI/CD deployment using GitHub Actions and AWS Elastic Beanstalk.
\</p>

\<p align="center">
\<b>Node.js · Express.js · MySQL · Docker · GitHub Actions · Amazon ECR · AWS Elastic Beanstalk · Amazon RDS\</b>
\</p>

\<p align="center">
\<img src="[https://img.shields.io/badge/Node.js-22-green?logo=node.js](https://img.shields.io/badge/Node.js-22-green?logo=node.js)" />
\<img src="[https://img.shields.io/badge/Express.js-Framework-black?logo=express](https://img.shields.io/badge/Express.js-Framework-black?logo=express)" />
\<img src="[https://img.shields.io/badge/MySQL-Database-blue?logo=mysql](https://img.shields.io/badge/MySQL-Database-blue?logo=mysql)" />
\<img src="[https://img.shields.io/badge/Docker-Containerization-blue?logo=docker](https://img.shields.io/badge/Docker-Containerization-blue?logo=docker)" />
\<img src="[https://img.shields.io/badge/GitHub_Actions-CI%2FCD-blue?logo=githubactions](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-blue?logo=githubactions)" />
\<img src="[https://img.shields.io/badge/Amazon_ECR-Container_Registry-orange?logo=amazonaws](https://img.shields.io/badge/Amazon_ECR-Container_Registry-orange?logo=amazonaws)" />
\<img src="[https://img.shields.io/badge/AWS-Elastic_Beanstalk-orange?logo=amazonaws](https://img.shields.io/badge/AWS-Elastic_Beanstalk-orange?logo=amazonaws)" />
\<img src="[https://img.shields.io/badge/Amazon_RDS-MySQL-orange?logo=amazonaws](https://img.shields.io/badge/Amazon_RDS-MySQL-orange?logo=amazonaws)" />
\</p>

---

## 🌐 Project Overview

MiniMart is a two-tier e-commerce application developed to demonstrate practical Cloud and DevOps engineering concepts.

Users can browse products, manage their shopping bag, and place sample orders. The application uses MySQL for data storage and is deployed on AWS using Docker and Elastic Beanstalk Cluster Mode.

An automated CI/CD pipeline using GitHub Actions builds the Docker image, pushes it to Amazon ECR, and deploys the application to AWS Elastic Beanstalk.

## 🏛️ AWS Deployment Architecture

### Application Architecture

```mermaid
flowchart TB
    U["👥 Users"] --> I["Internet / HTTPS"]
    I --> LB["Application Load Balancer"]
    
    subgraph AWS["AWS Cloud - eu-west-1"]
        subgraph EB["Elastic Beanstalk Environment - Cluster Mode"]
            LB --> APP["MiniMart Application"]
            APP --> C["Docker Container"]
        end
        
        C -->|"MySQL - TCP 3306"| RDS[("Amazon RDS - MySQL")]
    end
    
    RDS --> DB[("minimart Database")]
```

### Architecture Components

| Component                 | Responsibility                                 |
| ------------------------- | ---------------------------------------------- |
| Users                     | Access the MiniMart application                |
| Application Load Balancer | Distributes incoming application traffic       |
| AWS Elastic Beanstalk     | Manages application deployment in Cluster Mode |
| Docker                    | Packages the application into a container      |
| Amazon RDS                | Hosts the MySQL database                       |
| Security Groups           | Control application-to-database connectivity   |

## ⚙️ CI/CD Pipeline Architecture

The project uses GitHub Actions to automate application validation, Docker image creation, image publishing, and deployment.

```mermaid
flowchart TD
    A["👨‍💻 Developer Pushes Code"] --> B["GitHub Repository - main"]
    B --> C["GitHub Actions Trigger"]
    C --> D["Setup Node.js 22"]
    D --> E["Install Dependencies - npm ci"]
    E --> F["Validate Backend & Frontend"]
    F --> G["Build Docker Image"]
    G --> H["AWS Authentication using IAM OIDC"]
    H --> I["Amazon ECR Login"]
    I --> J["Tag Image with Git SHA and latest"]
    J --> K["Push Docker Image to Amazon ECR"]
    K --> L["Deploy to Elastic Beanstalk"]
    L --> M["🚀 MiniMart Application Deployed"]
```

### Pipeline Steps

1. **Source Code:** Developer pushes changes to the `main` branch.
2. **Workflow Trigger:** GitHub Actions automatically starts the pipeline.
3. **Dependency Installation:** Installs dependencies using `npm ci`.
4. **Code Validation:** Checks backend and frontend JavaScript syntax.
5. **Docker Build:** Builds the application Docker image.
6. **AWS Authentication:** Authenticates using GitHub Actions OIDC and an AWS IAM role.
7. **Amazon ECR Login:** Authenticates Docker with the ECR registry.
8. **Image Tagging:** Tags the image using the Git commit SHA and `latest`.
9. **Image Push:** Pushes both image tags to Amazon ECR.
10. **Deployment:** Deploys the new image to AWS Elastic Beanstalk.

### Why Git Commit SHA?

Each Docker image is tagged with the Git commit SHA that generated it.

- Identifies the exact source-code version.
- Avoids depending only on the mutable `latest` tag.
- Makes deployments easier to track.
- Helps identify previous image versions for rollback.

## ☁️ AWS Infrastructure

### 1. AWS Elastic Beanstalk

- Deployed the application using Cluster Mode.
- Runs the containerized application.
- Manages the underlying deployment infrastructure.

### 2. Amazon ECR

- Stores Docker images.
- Maintains images with Git SHA and `latest` tags.
- Provides the container image used for deployment.

### 3. Amazon RDS (MySQL)

- Hosts the application database.
- Stores product and order information.
- Uses private database connectivity.
- Allows application traffic through security-group rules on TCP port `3306`.

### 4. AWS IAM OIDC

- Configured GitHub Actions to authenticate with AWS using OIDC.
- Avoids storing long-lived AWS access keys in GitHub.
- Uses an IAM role with the required deployment permissions.

## 🛍️ Application Features

- Responsive product storefront
- Product category filters
- Add products to shopping bag
- Remove products from shopping bag
- Sample checkout functionality
- MySQL database integration
- Automatic database table initialization
- Health check endpoint

## 🧰 Tech Stack

| Category               | Technology                     |
| ---------------------- | ------------------------------ |
| Backend                | Node.js, Express.js            |
| Database               | MySQL                          |
| Containerization       | Docker                         |
| CI/CD                  | GitHub Actions                 |
| Container Registry     | Amazon ECR                     |
| Cloud Platform         | AWS                            |
| Application Deployment | Elastic Beanstalk Cluster Mode |
| Database Hosting       | Amazon RDS                     |
| Authentication         | AWS IAM OIDC                   |
| Version Control        | Git & GitHub                   |

## 🚀 Run Locally

### Prerequisites

- Node.js 20 or later
- MySQL 8.x
- Docker (optional)

### Clone the Repository

```bash
git clone https://github.com/AbhishekThite387/MiniMart.git
cd MiniMart
```

### Configure Environment Variables

Copy `.env.example` to `.env` and configure:

```env
PORT=8080
DB_HOST=localhost
DB_PORT=3306
DB_USER=your-db-user
DB_PASSWORD=your-db-password
DB_NAME=minimart
```

### Install Dependencies

```bash
npm install
```

### Start the Application

```bash
npm start
```

Open your browser:

```text
http://localhost:8080
```

## 🐳 Docker Setup

### Build Docker Image

```bash
docker build -t minimart:1.0 .
```

### Run Docker Container

```bash
docker run --name minimart \
  -p 8080:8080 \
  -e DB_HOST=your-db-host \
  -e DB_PORT=3306 \
  -e DB_USER=your-db-user \
  -e DB_PASSWORD=your-db-password \
  -e DB_NAME=minimart \
  minimart:1.0
```

## 🔐 Environment Configuration

The following variables are configured in the Elastic Beanstalk environment:

| Variable      | Description             |
| ------------- | ----------------------- |
| `PORT`        | Application port        |
| `DB_HOST`     | MySQL database endpoint |
| `DB_PORT`     | MySQL port              |
| `DB_USER`     | Database username       |
| `DB_PASSWORD` | Database password       |
| `DB_NAME`     | Database name           |

**Security:** Never commit `.env` files or database credentials to GitHub.

## 🔗 API Endpoints

| Method | Endpoint        | Description              |
| ------ | --------------- | ------------------------ |
| GET    | `/health`       | Application health check |
| GET    | `/api/products` | Retrieve products        |
| POST   | `/api/orders`   | Create a sample order    |

## 🧠 Key Learnings

- Containerizing applications using Docker.
- Building automated CI/CD pipelines using GitHub Actions.
- Implementing secure AWS authentication using IAM OIDC.
- Managing Docker images using Amazon ECR.
- Deploying applications using AWS Elastic Beanstalk Cluster Mode.
- Configuring application-to-database connectivity with Amazon RDS.
- Troubleshooting AWS networking and security-group configurations.
- Using Git commit SHA for Docker image versioning.

## 🧹 AWS Resource Cleanup

To avoid unnecessary AWS charges:

- Terminate unused Elastic Beanstalk environments.
- Delete RDS instances only after deciding whether to retain a final snapshot.
- Remove unused ECR images and repositories.
- Check for remaining load balancers and other billable infrastructure.
- Review snapshots and backups.

---

## 👨‍💻 Author

**Abhishek Thite**

Cloud & DevOps Enthusiast

\<p> \<a href="[https://github.com/AbhishekThite387](https://github.com/AbhishekThite387)">GitHub\</a> \</p>

---

\<p align="center"> ⭐ If you find this project useful, consider giving it a star! \</p>

\<p align="center"> \<b>Built to learn. Deployed to grow. 🚀\</b> \</p>

> **Disclaimer:** MiniMart is a learning/demo application. It does not process real payments and is not production-hardened.
