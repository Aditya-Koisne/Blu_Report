package com.blureport.repository;

import com.blureport.model.Report;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReportRepository extends MongoRepository<Report, String> {
    List<Report> findByUserIdOrderByCreatedAtDesc(String userId);
    List<Report> findByOrgIdOrderByCreatedAtDesc(String orgId);
    List<Report> findByUserIdAndStatus(String userId, String status);
}