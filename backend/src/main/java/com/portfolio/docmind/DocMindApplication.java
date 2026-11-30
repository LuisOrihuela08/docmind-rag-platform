package com.portfolio.docmind;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class DocMindApplication {

    public static void main(String[] args) {
        // Load .env from root of monorepo if present
        Dotenv rootDotenv = Dotenv.configure()
                .directory("../")
                .ignoreIfMissing()
                .load();

        rootDotenv.entries().forEach(entry -> {
            if (System.getProperty(entry.getKey()) == null && System.getenv(entry.getKey()) == null) {
                System.setProperty(entry.getKey(), entry.getValue());
            }
        });

        // Also check current backend directory
        Dotenv localDotenv = Dotenv.configure()
                .ignoreIfMissing()
                .load();

        localDotenv.entries().forEach(entry -> {
            if (System.getProperty(entry.getKey()) == null && System.getenv(entry.getKey()) == null) {
                System.setProperty(entry.getKey(), entry.getValue());
            }
        });

        SpringApplication.run(DocMindApplication.class, args);
    }
}
