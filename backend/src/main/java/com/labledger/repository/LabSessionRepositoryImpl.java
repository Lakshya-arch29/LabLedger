package com.labledger.repository;

import com.labledger.entity.LabSession;
import com.labledger.entity.ProfessorSubject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Fetch;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Repository
public class LabSessionRepositoryImpl implements LabSessionRepositoryCustom {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public List<LabSession> findAllFiltered(Long labId, Long batchId, LocalDate date) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<LabSession> query = cb.createQuery(LabSession.class);
        Root<LabSession> root = query.from(LabSession.class);

        Fetch<LabSession, ProfessorSubject> psFetch = root.fetch("professorSubject", JoinType.INNER);
        psFetch.fetch("professor", JoinType.INNER);
        psFetch.fetch("subject", JoinType.INNER);
        root.fetch("lab", JoinType.INNER);
        root.fetch("batch", JoinType.INNER);
        root.fetch("experiment", JoinType.LEFT);

        List<Predicate> predicates = new ArrayList<>();
        if (labId != null) {
            predicates.add(cb.equal(root.get("lab").get("id"), labId));
        }
        if (batchId != null) {
            predicates.add(cb.equal(root.get("batch").get("id"), batchId));
        }
        if (date != null) {
            predicates.add(cb.equal(root.get("sessionDate"), date));
        }

        if (!predicates.isEmpty()) {
            query.where(cb.and(predicates.toArray(new Predicate[0])));
        }
        query.orderBy(
                cb.asc(root.get("sessionDate")),
                cb.asc(root.get("startTime")),
                cb.asc(root.get("id"))
        );

        return entityManager.createQuery(query).getResultList();
    }
}
