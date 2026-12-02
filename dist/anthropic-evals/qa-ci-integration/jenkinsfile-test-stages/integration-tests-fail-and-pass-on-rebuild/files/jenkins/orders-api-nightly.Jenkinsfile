pipeline {
    agent {
        docker {
            image 'node:22.11-bookworm'
            label 'docker'
        }
    }

    triggers {
        cron('H 2 * * *')
    }

    environment {
        CI = 'true'
        QA_DB_URL = 'postgres://orders_qa:Qa-Orders-2024@qa-db-01.internal:5432/orders_qa'
    }

    options {
        timeout(time: 60, unit: 'MINUTES')
    }

    stages {
        stage('Install') {
            steps { sh 'npm ci' }
        }
        stage('Reset database') {
            steps { sh 'npm run db:reset' }
        }
        stage('Integration') {
            steps { sh 'npm run test:integration' }
        }
        stage('Contract') {
            steps { sh 'npm run test:contract' }
        }
    }

    post {
        always {
            junit 'reports/**/*.xml'
        }
    }
}
