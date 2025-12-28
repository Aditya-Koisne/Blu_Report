#!/bin/bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64
export PATH=$JAVA_HOME/bin:$PATH
export MONGO_URL=mongodb://localhost:27017/
export DB_NAME=test_db
export JWT_SECRET=voice-report-secret-key-2025-change-in-production
export EMERGENT_LLM_KEY=sk-emergent-b053b906a6e00E9Fd4

cd /app/backend
java -jar target/blu-report-api-1.0.0.jar
