package com.labledger.service;

import com.labledger.dto.CreateExperimentRequestDto;
import com.labledger.dto.ExperimentResponseDto;
import com.labledger.dto.UpdateExperimentRequestDto;
import com.labledger.entity.Experiment;
import com.labledger.entity.subject;
import com.labledger.exception.DuplicateResourceException;
import com.labledger.exception.InvalidRequestException;
import com.labledger.exception.ResourceNotFoundException;
import com.labledger.repository.ExperimentRepository;
import com.labledger.repository.MarksRepository;
import com.labledger.repository.SubjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ExperimentService {

    private final ExperimentRepository experimentRepository;
    private final SubjectRepository subjectRepository;
    private final MarksRepository marksRepository;

    public ExperimentService(ExperimentRepository experimentRepository,
                             SubjectRepository subjectRepository,
                             MarksRepository marksRepository) {
        this.experimentRepository = experimentRepository;
        this.subjectRepository = subjectRepository;
        this.marksRepository = marksRepository;
    }

    @Transactional
    public ExperimentResponseDto addExperiment(String subjectName, CreateExperimentRequestDto dto) {
        subject subj = resolveSubjectByNameWithCodeFallback(subjectName);

        if (experimentRepository.existsBySubjectIdAndExpNo(subj.getId(), dto.getExp_no())) {
            throw new DuplicateResourceException(
                    "Experiment number " + dto.getExp_no() + " already exists for subject " + subj.getName()
            );
        }

        Experiment experiment = new Experiment();
        experiment.setSubject(subj);
        experiment.setExpNo(dto.getExp_no());
        experiment.setTitle(dto.getTitle().trim());
        experiment.setMaxMarks(dto.getMax_marks());

        Experiment saved = experimentRepository.save(experiment);
        return entityToResponse(saved, "Experiment created successfully");
    }

    @Transactional(readOnly = true)
    public List<ExperimentResponseDto> getExperimentsBySubject(String subjectName) {
        subject subj = resolveSubjectByNameWithCodeFallback(subjectName);
        return experimentRepository.findBySubjectIdWithDetails(subj.getId())
                .stream()
                .map(experiment -> entityToResponse(experiment, "Experiment fetched"))
                .toList();
    }

    @Transactional
    public ExperimentResponseDto updateExperiment(Long id, UpdateExperimentRequestDto dto) {
        Experiment existing = experimentRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Experiment not found with id: " + id));

        OptimisticLockValidator.assertVersionMatches(
                "Experiment #" + id, dto.getVersion(), existing.getVersion()
        );

        if (marksRepository.existsByExperimentId(id)) {
            throw new IllegalStateException(
                    "Cannot update experiment " + id + " because marks have already been entered"
            );
        }

        Long subjectId = existing.getSubject().getId();
        if (experimentRepository.existsBySubjectIdAndExpNoAndIdNot(subjectId, dto.getExp_no(), id)) {
            throw new DuplicateResourceException(
                    "Experiment number " + dto.getExp_no() + " already exists for subject "
                            + existing.getSubject().getName()
            );
        }

        existing.setExpNo(dto.getExp_no());
        existing.setTitle(dto.getTitle().trim());
        existing.setMaxMarks(dto.getMax_marks());

        Experiment updated = experimentRepository.save(existing);
        return entityToResponse(updated, "Experiment updated successfully");
    }

    public subject resolveSubjectByNameWithCodeFallback(String subjectName) {
        if (subjectName == null || subjectName.isBlank()) {
            throw new InvalidRequestException("Subject name is required");
        }

        String normalized = subjectName.trim();
        List<subject> matchesByName = subjectRepository.findAllByNameIgnoreCase(normalized);
        if (matchesByName.size() == 1) {
            return matchesByName.get(0);
        }
        if (matchesByName.size() > 1) {
            throw new InvalidRequestException(
                    "Multiple subjects match name '" + normalized + "'; please specify subject code"
            );
        }

        return subjectRepository.findByCodeIgnoreCase(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found: " + normalized));
    }

    public ExperimentResponseDto entityToResponse(Experiment experiment, String message) {
        subject subj = experiment.getSubject();
        return ExperimentResponseDto.builder()
                .id(experiment.getId())
                .subjectId(subj.getId())
                .subjectCode(subj.getCode())
                .subjectName(subj.getName())
                .expNo(experiment.getExpNo())
                .title(experiment.getTitle())
                .maxMarks(experiment.getMaxMarks())
                .version(experiment.getVersion())
                .message(message)
                .build();
    }
}
