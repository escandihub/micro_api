pipeline {
  agent any

  options {
    timestamps()
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '10'))
  }

  environment {
    REGISTRY    = 'registry.example.com'          // tu registry (Docker Hub: docker.io)
    IMAGE       = "${REGISTRY}/api-links"
    TAG         = "${BUILD_NUMBER}"
    DEPLOY_HOST = 'deploy@tu-servidor.com'        // usuario@servidor destino
    DEPLOY_DIR  = '/opt/api-links'
    APP_PORT    = '3000'
  }

  stages {
    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Build imagen') {
      steps { sh 'docker build -t $IMAGE:$TAG -t $IMAGE:latest .' }
    }

    stage('Verificar') {
      steps { sh 'docker run --rm $IMAGE:$TAG node --check src/server.js' }
    }

    stage('Push al registry') {
      steps {
        withCredentials([usernamePassword(credentialsId: 'registry-creds',
                         usernameVariable: 'REG_USER', passwordVariable: 'REG_PASS')]) {
          sh '''
            echo "$REG_PASS" | docker login $REGISTRY -u "$REG_USER" --password-stdin
            docker push $IMAGE:$TAG
            docker push $IMAGE:latest
          '''
        }
      }
    }

    stage('Deploy') {
      when { branch 'main' }
      steps {
        withCredentials([
          file(credentialsId: 'api-links-env', variable: 'ENV_FILE'),                 // tu .env como "Secret file"
          usernamePassword(credentialsId: 'registry-creds',
                           usernameVariable: 'REG_USER', passwordVariable: 'REG_PASS')
        ]) {
          sshagent(['deploy-ssh-key']) {
            sh '''
              SSH="ssh -o StrictHostKeyChecking=no $DEPLOY_HOST"

              $SSH "mkdir -p $DEPLOY_DIR"
              scp -o StrictHostKeyChecking=no "$ENV_FILE" $DEPLOY_HOST:$DEPLOY_DIR/.env
              $SSH "chmod 600 $DEPLOY_DIR/.env"

              echo "$REG_PASS" | $SSH "docker login $REGISTRY -u $REG_USER --password-stdin"

              $SSH "docker pull $IMAGE:$TAG && \
                    (docker rm -f api-links || true) && \
                    docker run -d --name api-links --restart unless-stopped \
                      --env-file $DEPLOY_DIR/.env \
                      -e PORT=3000 -e UPLOAD_DIR=/app/uploads \
                      -p $APP_PORT:3000 \
                      -v api-links-uploads:/app/uploads \
                      $IMAGE:$TAG"

              $SSH "docker image prune -f"
            '''
          }
        }
      }
    }
  }

  post {
    always  { sh 'docker logout $REGISTRY || true' }
    success { echo "Deploy OK -> $IMAGE:$TAG" }
    failure { echo 'Pipeline falló, revisa los logs.' }
  }
}
