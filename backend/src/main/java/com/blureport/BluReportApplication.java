package com.blureport;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

@SpringBootApplication
@EnableMongoAuditing
public class BluReportApplication {
    public static void main(String[] args) {
        SpringApplication.run(BluReportApplication.class, args);
    }
}