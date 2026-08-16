import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {Activity,CalendarDays,CheckCircle2,FileText,HeartPulse,LogOut,MapPin,ShieldCheck,SlidersHorizontal,Sparkles,Trophy,Upload,Users,X,Stethoscope,AlertTriangle,Info,RefreshCw,Sun,Moon} from 'lucide-react';

import {
  api,
  login,
  register,
  profile,
  saveProfile,
  predict,
  whatIf,
  history,
  uploadMedicalRecord,
  medicalRecords,
  tracking,
  saveTracking,
  searchCare,
} from "./services/api";

import "./index.css";

/* =========================================================
   TYPES
========================================================= */

type Frequency = "Often" | "Sometimes" | "No";
type Severity = "Low" | "Medium" | "High";

type FamilyMember = {
  severity: Severity;
  conditions: string[];
  other: string;
};

type FamilyKey = "father" | "mother" | "siblings" | "grandparents";

type FamilyState = Record<FamilyKey, FamilyMember>;

type HealthProfile = {
  age: number;
  bmi: number;
  exercise_days: number;
  sleep_hours: number;
  stress_level: number;

  smoking: boolean;
  alcohol: boolean;

  smoking_frequency: Frequency;
  alcohol_frequency: Frequency;

  diet_quality: number;

  family_history: {
    father: number;
    mother: number;
    siblings: number;
    grandparents: number;
  };
};

type PlanTask = {
  id: string;
  title: string;
  text: string;
};

type ToastProps = {
  message: string;
  onClose: () => void;
};

/* =========================================================
   INITIAL VALUES
========================================================= */

const initial: HealthProfile = {
  age: 30,
  bmi: 22,
  exercise_days: 3,
  sleep_hours: 7,
  stress_level: 3,

  smoking: false,
  alcohol: false,

  smoking_frequency: "No",
  alcohol_frequency: "No",

  diet_quality: 3,

  family_history: {
    father: 0,
    mother: 0,
    siblings: 0,
    grandparents: 0,
  },
};

const CONDITIONS = [
  "Diabetes",
  "Heart disease",
  "High blood pressure",
  "Cancer",
  "Down syndrome",
  "Alzheimer's disease",
  "Thyroid disorder",
  "Stroke",
  "Other",
];

const FAMILY_NAMES: Record<FamilyKey, string> = {
  father: "Father",
  mother: "Mother",
  siblings: "Siblings",
  grandparents: "Grandparents",
};

const FAMILY_KEYS: FamilyKey[] = [
  "father",
  "mother",
  "siblings",
  "grandparents",
];

const freshFamily = (): FamilyState => ({
  father: {
    severity: "Low",
    conditions: [],
    other: "",
  },
  mother: {
    severity: "Low",
    conditions: [],
    other: "",
  },
  siblings: {
    severity: "Low",
    conditions: [],
    other: "",
  },
  grandparents: {
    severity: "Low",
    conditions: [],
    other: "",
  },
});

const today = (): string => {
  return new Date().toLocaleDateString("en-CA");
};

/* =========================================================
   SAFE LOCAL STORAGE HELPERS
========================================================= */

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);

    if (!value) {
      return fallback;
    }

    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore localStorage errors.
  }
}

/* =========================================================
   TOAST
========================================================= */

function Toast({ message, onClose }: ToastProps) {
  return (
    <div className="toast">
      <Sparkles size={23} />

      <div>
        <b>Update</b>
        <p className="muted">{message}</p>
      </div>

      <button
        type="button"
        className="iconBtn"
        onClick={onClose}
        aria-label="Close notification"
      >
        <X size={16} />
      </button>
    </div>
  );
}

/* =========================================================
   FAMILY HISTORY
========================================================= */

type FamilyHistoryProps = {
  family: FamilyState;
  setFamily: React.Dispatch<React.SetStateAction<FamilyState>>;
  onScoreChange: (
    score: HealthProfile["family_history"]
  ) => void;
};

function FamilyHistory({
  family,
  setFamily,
  onScoreChange,
}: FamilyHistoryProps) {
  const updateMember = (
    member: FamilyKey,
    changes: Partial<FamilyMember>
  ) => {
    setFamily((previous) => {
      const next: FamilyState = {
        ...previous,
        [member]: {
          ...previous[member],
          ...changes,
        },
      };

      const score: HealthProfile["family_history"] = {
        father:
          next.father.conditions.length > 0 ||
          next.father.other.trim().length > 0
            ? 1
            : 0,

        mother:
          next.mother.conditions.length > 0 ||
          next.mother.other.trim().length > 0
            ? 1
            : 0,

        siblings:
          next.siblings.conditions.length > 0 ||
          next.siblings.other.trim().length > 0
            ? 1
            : 0,

        grandparents:
          next.grandparents.conditions.length > 0 ||
          next.grandparents.other.trim().length > 0
            ? 1
            : 0,
      };

      onScoreChange(score);

      return next;
    });
  };

  const toggleCondition = (
    member: FamilyKey,
    condition: string
  ) => {
    setFamily((previous) => {
      const currentConditions =
        previous[member].conditions;

      const updatedConditions =
        currentConditions.includes(condition)
          ? currentConditions.filter(
              (item) => item !== condition
            )
          : [...currentConditions, condition];

      const next: FamilyState = {
        ...previous,
        [member]: {
          ...previous[member],
          conditions: updatedConditions,
        },
      };

      const score: HealthProfile["family_history"] = {
        father:
          next.father.conditions.length > 0 ||
          next.father.other.trim().length > 0
            ? 1
            : 0,

        mother:
          next.mother.conditions.length > 0 ||
          next.mother.other.trim().length > 0
            ? 1
            : 0,

        siblings:
          next.siblings.conditions.length > 0 ||
          next.siblings.other.trim().length > 0
            ? 1
            : 0,

        grandparents:
          next.grandparents.conditions.length > 0 ||
          next.grandparents.other.trim().length > 0
            ? 1
            : 0,
      };

      onScoreChange(score);

      return next;
    });
  };

  return (
    <section className="card">
      <div className="sectionHead">
        <div>
          <h2>Connected family history</h2>

          <p className="muted">
            Record multiple conditions and severity for each
            relative.
          </p>
        </div>

        <span className="pill">
          Multiple conditions supported
        </span>
      </div>

      <div className="familyGrid">
        {FAMILY_KEYS.map((member) => {
          const person = family[member];

          const hasRecordedData =
            person.conditions.length > 0 ||
            person.other.trim().length > 0;

          return (
            <div className="familyCard" key={member}>
              <h3>{FAMILY_NAMES[member]}</h3>

              <label className="label">
                Overall relevance
              </label>

              <select
                className="input"
                value={person.severity}
                onChange={(event) =>
                  updateMember(member, {
                    severity:
                      event.target.value as Severity,
                  })
                }
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>

              <label className="label gapTop">
                Known conditions
              </label>

              <div className="checkList">
                {CONDITIONS.map((condition) => (
                  <label
                    className="pill check"
                    key={condition}
                  >
                    <input
                      type="checkbox"
                      checked={person.conditions.includes(
                        condition
                      )}
                      onChange={() =>
                        toggleCondition(
                          member,
                          condition
                        )
                      }
                    />

                    {condition}
                  </label>
                ))}
              </div>

              <label className="label gapTop">
                Other condition
              </label>

              <input
                className="input"
                placeholder="Type another condition"
                value={person.other}
                onChange={(event) =>
                  updateMember(member, {
                    other: event.target.value,
                  })
                }
              />

              {hasRecordedData && (
                <div className="recorded">
                  Recorded:{" "}
                  {[
                    ...person.conditions.filter(
                      (item) => item !== "Other"
                    ),
                    person.other.trim(),
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* =========================================================
   HEALTH FORM
========================================================= */

type HealthFormProps = {
  data: HealthProfile;
  setData: React.Dispatch<
    React.SetStateAction<HealthProfile>
  >;
  onPredict: () => void;
  family: FamilyState;
  setFamily: React.Dispatch<
    React.SetStateAction<FamilyState>
  >;
};

function HealthForm({
  data,
  setData,
  onPredict,
  family,
  setFamily,
}: HealthFormProps) {
  const setNumber = (
    key:
      | "age"
      | "bmi"
      | "exercise_days"
      | "sleep_hours"
      | "stress_level"
      | "diet_quality",
    value: number
  ) => {
    setData((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const setFrequency = (
    key:
      | "smoking_frequency"
      | "alcohol_frequency",
    value: Frequency
  ) => {
    setData((previous) => ({
      ...previous,
      [key]: value,

      smoking:
        key === "smoking_frequency"
          ? value !== "No"
          : previous.smoking,

      alcohol:
        key === "alcohol_frequency"
          ? value !== "No"
          : previous.alcohol,
    }));
  };

  const numericFields = [
    {
      key: "age" as const,
      label: "Age",
      min: 1,
      max: 120,
    },
    {
      key: "bmi" as const,
      label: "BMI",
      min: 10,
      max: 70,
    },
    {
      key: "exercise_days" as const,
      label: "Exercise days/week",
      min: 0,
      max: 7,
    },
    {
      key: "sleep_hours" as const,
      label: "Sleep hours",
      min: 0,
      max: 16,
    },
    {
      key: "stress_level" as const,
      label: "Stress (1–5)",
      min: 1,
      max: 5,
    },
    {
      key: "diet_quality" as const,
      label: "Diet quality (1–5)",
      min: 1,
      max: 5,
    },
  ];

  return (
    <section className="card">
      <h2>Health & lifestyle profile</h2>

      <p className="muted">
        Preventive risk awareness and lifestyle planning —
        not a diagnosis.
      </p>

      <div className="formGrid">
        {numericFields.map((field) => (
          <div key={field.key}>
            <label className="label">
              {field.label}
            </label>

            <input
              className="input"
              type="number"
              min={field.min}
              max={field.max}
              value={data[field.key]}
              onChange={(event) =>
                setNumber(
                  field.key,
                  Number(event.target.value)
                )
              }
            />
          </div>
        ))}
      </div>

      <div className="formGrid two">
        <div>
          <label className="label">
            Smoking pattern
          </label>

          <select
            className="input"
            value={data.smoking_frequency}
            onChange={(event) =>
              setFrequency(
                "smoking_frequency",
                event.target.value as Frequency
              )
            }
          >
            <option value="Often">Often</option>
            <option value="Sometimes">
              Sometimes
            </option>
            <option value="No">No</option>
          </select>
        </div>

        <div>
          <label className="label">
            Alcohol pattern
          </label>

          <select
            className="input"
            value={data.alcohol_frequency}
            onChange={(event) =>
              setFrequency(
                "alcohol_frequency",
                event.target.value as Frequency
              )
            }
          >
            <option value="Often">Often</option>
            <option value="Sometimes">
              Sometimes
            </option>
            <option value="No">No</option>
          </select>
        </div>
      </div>

      <FamilyHistory
        family={family}
        setFamily={setFamily}
        onScoreChange={(familyHistory) =>
          setData((previous) => ({
            ...previous,
            family_history: familyHistory,
          }))
        }
      />

      <button
        type="button"
        className="btn primary"
        onClick={onPredict}
      >
        <Activity size={16} />
        Run risk assessment
      </button>
    </section>
  );
}

/* =========================================================
   MEDICAL RECORDS
========================================================= */

type MedicalRecordsProps = {
  onUploaded: (record: any) => void;
};

function MedicalRecords({
  onUploaded,
}: MedicalRecordsProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    medicalRecords()
      .then((records: any[]) => {
        setRows(Array.isArray(records) ? records : []);
      })
      .catch(() => {
        setRows([]);
      });
  }, []);

  async function choose(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setMessage("");

    if (file.type !== "application/pdf") {
      setMessage("Please select a PDF.");
      return;
    }

    setBusy(true);

    try {
      const record = await uploadMedicalRecord(file);

      setRows((previous) => [
        record,
        ...previous,
      ]);

      onUploaded(record);

      setMessage(
        "Record processed. Review the extracted findings before applying suggested values to your assessment."
      );
    } catch (error: any) {
      setMessage(
        error?.message ||
          "Unable to process the medical record."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="sectionHead">
        <div>
          <h2>
            <FileText size={20} />
            Medical history records
          </h2>

          <p className="muted">
            Optional PDF. The system extracts readable
            measurements, family-history mentions and
            lifestyle clues for review; it does not
            diagnose from the document.
          </p>
        </div>

        <span className="pill">
          Private patient workspace
        </span>
      </div>

      <label className="btn secondary">
        <Upload size={16} />

        {busy
          ? "Processing…"
          : "Upload medical history PDF"}

        <input
          hidden
          type="file"
          accept="application/pdf"
          onChange={choose}
        />
      </label>

      {message && (
        <p className="muted">{message}</p>
      )}

      {rows.map((record) => (
        <RecordCard
          key={record.id}
          record={record}
          onApply={onUploaded}
        />
      ))}
    </section>
  );
}

/* =========================================================
   RECORD CARD
========================================================= */

type RecordCardProps = {
  record: any;
  onApply: (record: any) => void;
};

function RecordCard({
  record,
  onApply,
}: RecordCardProps) {
  const [applied, setApplied] = useState(false);

  const summary = record?.summary || {};
  const findings = Array.isArray(summary.findings)
    ? summary.findings
    : [];

  const suggestedProfile =
    summary.suggested_profile || {};

  const handleApply = () => {
    onApply(record);
    setApplied(true);
  };

  return (
    <div className="recordCard">
      <div className="sectionHead">
        <div>
          <b>{record?.filename || "Medical record"}</b>

          {record?.uploaded_at && (
            <div className="muted">
              Uploaded{" "}
              {new Date(
                record.uploaded_at
              ).toLocaleString()}
            </div>
          )}
        </div>

        {summary.care_review_recommended && (
          <span className="warningPill">
            <AlertTriangle size={14} />
            Professional review suggested
          </span>
        )}
      </div>

      {findings.length > 0 ? (
        <div className="findingGrid">
          {findings.map(
            (finding: any, index: number) => (
              <div
                className="finding"
                key={index}
              >
                <b>{finding?.title}</b>

                <span>
                  {finding?.value}

                  {finding?.unit
                    ? ` ${finding.unit}`
                    : ""}
                </span>
              </div>
            )
          )}
        </div>
      ) : (
        <p className="muted">
          No structured findings were extracted.
        </p>
      )}

      {Object.keys(suggestedProfile).length >
        0 && (
        <>
          <h4>Suggested assessment updates</h4>

          <div className="muted">
            {Object.entries(
              suggestedProfile
            ).map(([key, value]) => (
              <span
                className="pill"
                style={{ marginRight: 6 }}
                key={key}
              >
                {key}: {String(value)}
              </span>
            ))}
          </div>

          {applied ? (
            <div className="infoBanner" style={{ marginTop: 12 }}>
              <CheckCircle2 size={18} />
              <div>
                <b>Applied to your assessment</b>
                <div className="muted">
                  {Object.entries(suggestedProfile)
                    .map(([key, value]) => `${key} → ${String(value)}`)
                    .join(", ")}
                </div>
                <div className="tiny" style={{ marginTop: 6 }}>
                  Go to the Assessment tab to review these values and run the risk assessment.
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="btn primary small"
              onClick={handleApply}
            >
              Apply to assessment
            </button>
          )}
        </>
      )}

      {summary.disclaimer && (
        <p className="tiny">
          <Info size={13} />
          {summary.disclaimer}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   NUTRIENT ACTIONS
========================================================= */

function NutrientActions({
  record,
}: {
  record: any;
}) {
  const findings =
    record?.summary?.findings || [];

  const lowVitaminD = findings.some(
    (item: any) =>
      String(item?.title || "")
        .toLowerCase()
        .includes("vitamin d")
  );

  const glucose = findings.some(
    (item: any) => {
      const title = String(
        item?.title || ""
      ).toLowerCase();

      return (
        title.includes("glucose") ||
        title.includes("hba1c")
      );
    }
  );

  const ldl = findings.some(
    (item: any) =>
      String(item?.title || "")
        .toLowerCase()
        .includes("ldl")
  );

  return (
    <>
      {lowVitaminD && (
        <PlanItem
          title="Vitamin D support"
          text="Include vitamin-D-containing foods such as fatty fish, egg yolk or fortified foods. Ask a clinician whether your level needs follow-up or supplementation; do not self-prescribe a dose."
        />
      )}

      {glucose && (
        <PlanItem
          title="Blood-sugar friendly meals"
          text="Prefer vegetables, pulses, whole grains and balanced protein; reduce frequent sugary drinks and refined snacks."
        />
      )}

      {ldl && (
        <PlanItem
          title="Heart-friendly food choices"
          text="Favor oats, beans, vegetables, nuts and unsaturated fats; limit frequent high-saturated-fat foods."
        />
      )}
    </>
  );
}

/* =========================================================
   PLAN ITEM
========================================================= */

type PlanItemProps = {
  title: string;
  text: string;
  done?: boolean;
  onToggle?: () => void;
};

function PlanItem({
  title,
  text,
  done = false,
  onToggle,
}: PlanItemProps) {
  return (
    <div className="task">
      <input
        type="checkbox"
        checked={done}
        onChange={() => onToggle?.()}
      />

      <div>
        <span className="eyebrow">
          ACTION
        </span>

        <h3 className={done ? "strike" : ""}>
          {title}
        </h3>

        <p className="muted">{text}</p>
      </div>

      {done && <CheckCircle2 size={24} />}
    </div>
  );
}

/* =========================================================
   PERSONALIZED PLAN
========================================================= */

type PersonalizedPlanProps = {
  data: HealthProfile;
  record: any;
  onProgress: (message: string) => void;
};

function PersonalizedPlan({
  data,
  record,
  onProgress,
}: PersonalizedPlanProps) {
  const storageKey = "ghg_plan_v5";

  const defaults = useMemo<PlanTask[]>(() => {
    const tasks: PlanTask[] = [
      {
        id: "food",
        title: "Build a nutrient-rich plate",
        text: "Add vegetables or fruit, a protein source and a whole-grain option across your meals.",
      },

      {
        id: "walk",
        title: "20–30 minute brisk walk",
        text: "Choose a comfortable pace and build gradually. Stop if you feel unwell.",
      },

      {
        id: "strength",
        title: "Strength routine twice this week",
        text: "Try sit-to-stands or squats, wall push-ups and supported lunges.",
      },

      {
        id: "mobility",
        title: "10-minute mobility",
        text: "Gentle stretching for shoulders, hips, back and legs.",
      },

      {
        id: "sleep",
        title: "Protect your sleep routine",
        text: "Keep a consistent sleep/wake time and aim for a regular 7–9 hour window when appropriate.",
      },

      {
        id: "stress",
        title: "5-minute stress reset",
        text: "Use slow breathing, a short walk, music, journaling or another calming activity when stress rises.",
      },
    ];

    if (
      data.smoking_frequency !== "No"
    ) {
      tasks.push({
        id: "smoking",
        title: "Smoking craving replacement",
        text: "Delay the next cigarette, drink water, walk, cook, exercise, call someone or do a hobby during the craving.",
      });
    }

    if (
      data.alcohol_frequency !== "No"
    ) {
      tasks.push({
        id: "alcohol",
        title:
          "Alcohol-free alternative activity",
        text: "Plan alcohol-free days and replace the usual drink with water/tea plus cooking, exercise, hobbies or social activity.",
      });
    }

    if (
      Object.values(
        data.family_history
      ).some((value) => value > 0)
    ) {
      tasks.push({
        id: "family",
        title:
          "Keep family history updated",
        text: "Review conditions and severity periodically and share important history with a qualified professional when appropriate.",
      });
    }

    return tasks;
  }, [data]);

  const [done, setDone] =
    useState<Record<string, boolean>>(
      () =>
        readStorage<Record<string, boolean>>(
          storageKey,
          {}
        )
    );

  const toggle = (id: string) => {
    setDone((previous) => {
      const next = {
        ...previous,
        [id]: !previous[id],
      };

      writeStorage(storageKey, next);

      if (next[id]) {
        const task = defaults.find(
          (item) => item.id === id
        );

        onProgress(
          `You completed: ${
            task?.title || "action"
          }.`
        );
      }

      return next;
    });
  };

  const completedCount =
    defaults.filter(
      (task) => done[task.id]
    ).length;

  const percentage = Math.round(
    (completedCount /
      Math.max(defaults.length, 1)) *
      100
  );

  return (
    <section className="card">
      <div className="sectionHead">
        <div>
          <h2>
            Personalized lifestyle plan
          </h2>

          <p className="muted">
            Turn recommendations into small
            actions you can actually complete.
          </p>
        </div>

        <span className="pill">
          <Trophy size={14} />
          {percentage}% complete
        </span>
      </div>

      <div className="bar">
        <div
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>

      <div className="taskList">
        {defaults.map((task) => (
          <PlanItem
            key={task.id}
            title={task.title}
            text={task.text}
            done={!!done[task.id]}
            onToggle={() =>
              toggle(task.id)
            }
          />
        ))}
      </div>

      {record && (
        <div className="subcard">
          <h3>
            Record-aware nutrition actions
          </h3>

          <NutrientActions record={record} />
        </div>
      )}
    </section>
  );
}

/* =========================================================
   DAILY TRACKING
========================================================= */

type TrackingData = {
  date: string;
  sleep_hours: number;
  water_glasses: number;
  steps: number;
  mood: number;
  stress: number;
  exercise_completed: boolean;
  habits: Record<string, boolean>;
};

function DailyTracking({
  onProgress,
}: {
  onProgress: (message: string) => void;
}) {
  const date = today();

  const [trackingData, setTrackingData] =
    useState<TrackingData>({
      date,
      sleep_hours: 7,
      water_glasses: 6,
      steps: 5000,
      mood: 3,
      stress: 3,
      exercise_completed: false,
      habits: {},
    });

  const [week, setWeek] =
    useState<Record<string, boolean>>(
      () =>
        readStorage<Record<string, boolean>>(
          "ghg_week_v5",
          {}
        )
    );

  useEffect(() => {
    tracking()
      .then((rows: TrackingData[]) => {
        const found = rows?.find(
          (row) => row.date === date
        );

        if (found) {
          setTrackingData(found);
        }
      })
      .catch(() => {});
  }, [date]);

  async function save() {
    try {
      await saveTracking(trackingData);

      onProgress(
        "Today's health tracking was saved. Keep building your streak!"
      );
    } catch (error: any) {
      onProgress(
        error?.message ||
          "Unable to save today's tracking."
      );
    }
  }

  const toggleDay = (day: string) => {
    setWeek((previous) => {
      const next = {
        ...previous,
        [day]: !previous[day],
      };

      writeStorage(
        "ghg_week_v5",
        next
      );

      if (next[day]) {
        onProgress(
          `${day} exercise marked complete.`
        );
      }

      return next;
    });
  };

  const completedDays =
    Object.values(week).filter(Boolean)
      .length;

  const trackingFields = [
    ["sleep_hours", "Sleep hours"],
    ["water_glasses", "Water glasses"],
    ["steps", "Steps"],
    ["mood", "Mood (1–5)"],
    ["stress", "Stress (1–5)"],
  ] as const;

  return (
    <div className="grid">
      <section className="card">
        <h2>
          <CalendarDays size={20} />
          Daily health tracker
        </h2>

        <p className="muted">
          The date is automatic and uses today's
          date. A new record is created for each
          day.
        </p>

        <div className="formGrid">
          {trackingFields.map(
            ([key, label]) => (
              <div key={key}>
                <label className="label">
                  {label}
                </label>

                <input
                  className="input"
                  type="number"
                  min={0}
                  value={trackingData[key]}
                  onChange={(event) =>
                    setTrackingData(
                      (previous) => ({
                        ...previous,
                        [key]: Number(
                          event.target.value
                        ),
                      })
                    )
                  }
                />
              </div>
            )
          )}
        </div>

        <label className="pill check gapTop">
          <input
            type="checkbox"
            checked={
              trackingData.exercise_completed
            }
            onChange={(event) =>
              setTrackingData(
                (previous) => ({
                  ...previous,
                  exercise_completed:
                    event.target.checked,
                })
              )
            }
          />

          Exercise completed today
        </label>

        <button
          type="button"
          className="btn primary gapTop"
          onClick={save}
        >
          Save today's tracking
        </button>
      </section>

      <section className="card">
        <h3>
          Weekly exercise checklist
        </h3>

        <p className="muted">
          {completedDays}/7 days completed
        </p>

        <div className="weekGrid">
          {[
            "Mon",
            "Tue",
            "Wed",
            "Thu",
            "Fri",
            "Sat",
            "Sun",
          ].map((day) => (
            <label
              className="pill check"
              key={day}
            >
              <input
                type="checkbox"
                checked={!!week[day]}
                onChange={() =>
                  toggleDay(day)
                }
              />

              {day}
            </label>
          ))}
        </div>

        <h4>Suggested rotation</h4>

        <ul className="muted">
          <li>
            Mon — brisk walk 20–30 min
          </li>

          <li>
            Tue — strength: squats + wall
            push-ups
          </li>

          <li>
            Wed — mobility/stretching
          </li>

          <li>
            Thu — walk or cycling
          </li>

          <li>
            Fri — strength routine
          </li>

          <li>
            Sat — enjoyable activity or sport
          </li>

          <li>
            Sun — recovery walk +
            stretching
          </li>
        </ul>
      </section>
    </div>
  );
}

/* =========================================================
   RISK RESULT
========================================================= */

type RiskResultProps = {
  result: any;
  data: HealthProfile;
  record: any;
  onProgress: (message: string) => void;
};

function RiskResult({
  result,
  data,
  record,
  onProgress,
}: RiskResultProps) {
  const probability =
    Number(result?.risk_probability) || 0;

  const healthScore =
    Number(result?.health_score) || 0;

  const high = probability >= 0.6;
  const moderate = probability >= 0.3;

  return (
    <section className="card">
      <h2>Risk result</h2>

      <div className="resultTop">
        <div>
          <div className="riskNumber">
            {Math.round(
              probability * 100
            )}
            %
          </div>

          <span className="pill">
            {result?.risk_label ||
              "Assessment complete"}
          </span>
        </div>

        <div className="scoreBox">
          <b>
            Overall health score:{" "}
            {healthScore}/100
          </b>

          <div className="bar">
            <div
              style={{
                width: `${Math.max(
                  0,
                  Math.min(
                    healthScore,
                    100
                  )
                )}%`,
              }}
            />
          </div>
        </div>
      </div>

      <p className="muted">
        Preventive risk-awareness output from
        the structured information provided. It
        is not a diagnosis.
      </p>

      {record && (
        <div className="infoBanner">
          <FileText size={18} />

          <div>
            <b>
              Medical record considered
            </b>

            <div className="muted">
              Your uploaded record is linked to
              this assessment. Extracted values
              should be confirmed before relying
              on them.
            </div>
          </div>
        </div>
      )}

      <PersonalizedPlan
        data={data}
        record={record}
        onProgress={onProgress}
      />

      {(high ||
        moderate ||
        record?.summary
          ?.care_review_recommended) && (
        <div className="escalation">
          <Stethoscope size={22} />

          <div>
            <h3>
              {high
                ? "Professional evaluation recommended"
                : record?.summary
                    ?.care_review_recommended
                ? "Medical-record review suggested"
                : "Consider professional advice"}
            </h3>

            <p className="muted">
              This app does not diagnose disease.
              A qualified professional can review
              persistent concerns or findings from
              the original record.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

/* =========================================================
   WHAT IF
========================================================= */

function WhatIf({
  data,
}: {
  data: HealthProfile;
}) {
  const [changes, setChanges] =
    useState<HealthProfile>({
      ...data,
      exercise_days: 5,
      sleep_hours: 8,
      stress_level: 2,
    });

  const [output, setOutput] =
    useState<any>(null);

  useEffect(() => {
    setChanges((previous) => ({
      ...previous,
      ...data,
    }));
  }, [data]);

  const fields = [
    [
      "exercise_days",
      "Exercise days/week",
    ],
    ["sleep_hours", "Sleep hours"],
    ["stress_level", "Stress (1–5)"],
    ["diet_quality", "Diet quality (1–5)"],
  ] as const;

  async function runSimulation() {
    try {
      const result = await whatIf({
        current: data,
        changes,
      });

      setOutput(result);
    } catch {
      setOutput(null);
    }
  }

  return (
    <section className="card">
      <h2>
        What-if Health Simulator
      </h2>

      <p className="muted">
        This answers: "If I changed these
        lifestyle inputs, how would the current
        model estimate change?" It is a
        mathematical simulation, not a promise
        of future health.
      </p>

      <div className="subcard">
        <div className="formGrid">
          {fields.map(([key, label]) => (
            <div key={key}>
              <label className="label">
                {label}
              </label>

              <input
                className="input"
                type="number"
                value={changes[key]}
                onChange={(event) =>
                  setChanges(
                    (previous) => ({
                      ...previous,
                      [key]: Number(
                        event.target.value
                      ),
                    })
                  )
                }
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          className="btn primary gapTop"
          onClick={runSimulation}
        >
          Run simulation
        </button>
      </div>

      {output && (
        <div className="simulation">
          <h3>
            Simulation result
          </h3>

          <p>
            Current model estimate:{" "}
            <b>
              {Math.round(
                output.current
                  .risk_probability * 100
              )}
              %
            </b>
          </p>

          <p>
            What-if model estimate:{" "}
            <b>
              {Math.round(
                output.simulated
                  .risk_probability * 100
              )}
              %
            </b>
          </p>

          <p>
            Estimated model change:{" "}
            <b>
              {output.risk_reduction >= 0
                ? "−"
                : "+"}
              {Math.abs(
                Math.round(
                  output.risk_reduction * 100
                )
              )}{" "}
              percentage points
            </b>
          </p>

          <p>
            Health score:{" "}
            <b>
              {output.current.health_score}{" "}
              →{" "}
              {output.simulated.health_score}
            </b>
          </p>

          <p className="tiny">
            "4 percentage points" means 9% − 5%
            = 4 percentage points. It does not
            mean a guaranteed 4% reduction in
            disease risk.
          </p>
        </div>
      )}
    </section>
  );
}

/* =========================================================
   CARE SEARCH
========================================================= */

function Care({
  risk,
}: {
  risk: any;
}) {
  const [location, setLocation] =
    useState("Chennai");

  const [specialty, setSpecialty] =
    useState("general");

  const [rows, setRows] =
    useState<any[]>([]);

  const [message, setMessage] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const search = async () => {
    try {
      setMessage("");
      setLoading(true);

      const response =
        await searchCare(
          location,
          specialty
        );

      setRows(
        Array.isArray(response?.results)
          ? response.results
          : []
      );

      if (
        Array.isArray(response?.results) &&
        response.results.length === 0
      ) {
        setMessage(
          "No results found for this area yet. Try a nearby city name or a different care type."
        );
      }
    } catch (error: any) {
      setMessage(
        error?.message ||
          "Unable to find nearby care."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card">
      <div className="sectionHead">
        <div>
          <h2>
            <MapPin size={20} />
            Find care near you
          </h2>

          <p className="muted">
            Use this only when you want
            professional care or your assessment
            suggests review. Location results are
            not clinician-credential verification.
          </p>
        </div>

        <span className="pill">
          Risk:{" "}
          {risk
            ? risk.risk_label
            : "not assessed"}
        </span>
      </div>

      <div className="formGrid two">
        <div>
          <label className="label">
            Area / PIN code
          </label>

          <input
            className="input"
            value={location}
            onChange={(event) =>
              setLocation(
                event.target.value
              )
            }
            placeholder="e.g. Chennai 600069"
          />
        </div>

        <div>
          <label className="label">
            Care type
          </label>

          <select
            className="input"
            value={specialty}
            onChange={(event) =>
              setSpecialty(
                event.target.value
              )
            }
          >
            <option value="general">
              General physician / clinic
            </option>

            <option value="nutrition">
              Dietitian / nutrition
            </option>

            <option value="hospital">
              Hospital
            </option>
          </select>
        </div>
      </div>

      <button
        type="button"
        className={`btn primary gapTop${loading ? " loading" : ""}`}
        onClick={search}
        disabled={loading}
      >
        <MapPin size={16} />
        Search nearby care
      </button>

      {message && (
        <p className="danger">
          {message}
        </p>
      )}

      <div className="careList">
        {rows.map((row, index) => (
          <div
            className="careCard"
            key={`${row.name || "care"}-${index}`}
          >
            <b>{row.name}</b>

            <p className="muted">
              {row.address}
            </p>

            {row.map_url && (
              <a
                className="btn secondary"
                href={row.map_url}
                target="_blank"
                rel="noreferrer"
              >
                Directions
              </a>
            )}
          </div>
        ))}
      </div>

      <p className="tiny">
        For production, credential verification
        should be connected to an authorized
        medical registry. This demo uses
        OpenStreetMap for location discovery.
      </p>
    </section>
  );
}

/* =========================================================
   PATIENT
========================================================= */

function Patient({
  logout,
  theme,
  setTheme,
}: {
  logout: () => void;
  theme: string;
  setTheme: (t: string) => void;
}) {
  const [data, setData] =
    useState<HealthProfile>(initial);

  const [family, setFamily] =
    useState<FamilyState>(
      freshFamily()
    );

  const [result, setResult] =
    useState<any>(null);

  const [record, setRecord] =
    useState<any>(null);

  const [tab, setTab] =
    useState("assessment");

  const [historyRows, setHistoryRows] =
    useState<any[]>([]);

  const [toast, setToast] =
    useState("");

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    profile()
      .then((profileData: any) => {
        if (!profileData) {
          return;
        }

        setData((previous) => ({
          ...previous,
          ...profileData,

          smoking_frequency:
            profileData.smoking
              ? "Sometimes"
              : "No",

          alcohol_frequency:
            profileData.alcohol
              ? "Sometimes"
              : "No",
        }));
      })
      .catch(() => {});

    history()
      .then((rows: any[]) => {
        setHistoryRows(
          Array.isArray(rows) ? rows : []
        );
      })
      .catch(() => {});

    medicalRecords()
      .then((rows: any[]) => {
        if (
          Array.isArray(rows) &&
          rows.length > 0
        ) {
          setRecord(rows[0]);
        }
      })
      .catch(() => {});
  }, []);

  const showProgress = (
    messageText: string
  ) => {
    setToast(messageText);

    window.setTimeout(() => {
      setToast("");
    }, 4500);
  };

  const applyRecord = (uploadedRecord: any) => {
    setRecord(uploadedRecord);
    setTab("assessment");

    const suggested =
      uploadedRecord?.summary
        ?.suggested_profile || {};

    setData((previous) => ({
      ...previous,
      ...suggested,

      family_history: {
        ...previous.family_history,
      },

      smoking:
        suggested.smoking ??
        previous.smoking,

      alcohol:
        suggested.alcohol ??
        previous.alcohol,

      smoking_frequency:
        suggested.smoking
          ? "Sometimes"
          : previous.smoking_frequency,

      alcohol_frequency:
        suggested.alcohol
          ? "Sometimes"
          : previous.alcohol_frequency,
    }));

    const recordFamily =
      uploadedRecord?.summary
        ?.family_history || {};

    setFamily((previous) => {
      const next = {
        ...previous,
      };

      FAMILY_KEYS.forEach((key) => {
        const familyData =
          recordFamily[key];

        if (familyData?.present) {
          next[key] = {
            ...next[key],

            severity: "Medium",

            conditions:
              next[key].conditions.includes(
                "Other"
              )
                ? next[key].conditions
                : [
                    ...next[key]
                      .conditions,
                    "Other",
                  ],

            other:
              familyData.text || "",
          };
        }
      });

      return next;
    });

    // Build a message that reports exactly what was extracted, instead of
    // a generic celebration toast.
    const appliedFields = Object.keys(suggested);

    const findingCount = Array.isArray(
      uploadedRecord?.summary?.findings
    )
      ? uploadedRecord.summary.findings.length
      : 0;

    if (appliedFields.length > 0) {
      showProgress(
        `Applied from your record: ${appliedFields.join(
          ", "
        )}${
          findingCount
            ? ` — plus ${findingCount} flagged finding${
                findingCount === 1 ? "" : "s"
              } shown above`
            : ""
        }. Review these values, then run the risk assessment.`
      );
    } else if (findingCount > 0) {
      showProgress(
        `${findingCount} finding${
          findingCount === 1 ? "" : "s"
        } were flagged from your record, but no profile fields could be auto-applied. Review the findings above and update your assessment manually if needed.`
      );
    } else {
      showProgress(
        "No structured values could be extracted from this record. Check that it contains readable text in the expected format (see upload guidance below)."
      );
    }
  };

  async function runAssessment() {
    setMessage("");

    try {
      await saveProfile(data);

      const assessment =
        await predict(data);

      setResult(assessment);

      const updatedHistory =
        await history();

      setHistoryRows(
        Array.isArray(updatedHistory)
          ? updatedHistory
          : []
      );
    } catch (error: any) {
      setMessage(
        error?.message ||
          "Prediction failed. Make sure the backend is running."
      );
    }
  }

  return (
    <Layout
      tab={tab}
      setTab={setTab}
      logout={logout}
      theme={theme}
      setTheme={setTheme}
    >
      <>
        {tab === "assessment" && (
          <>
            <HealthForm
              data={data}
              setData={setData}
              onPredict={runAssessment}
              family={family}
              setFamily={setFamily}
            />

            <MedicalRecords
              onUploaded={applyRecord}
            />

            {result && (
              <RiskResult
                result={result}
                data={data}
                record={record}
                onProgress={showProgress}
              />
            )}
          </>
        )}

        {tab === "tracking" && (
          <DailyTracking
            onProgress={showProgress}
          />
        )}

        {tab === "family" && (
          <FamilyHistory
            family={family}
            setFamily={setFamily}
            onScoreChange={(familyHistory) =>
              setData((previous) => ({
                ...previous,
                family_history:
                  familyHistory,
              }))
            }
          />
        )}

        {tab === "medical" && (
          <MedicalRecords
            onUploaded={applyRecord}
          />
        )}

        {tab === "whatif" && (
          <WhatIf data={data} />
        )}

        {tab === "history" && (
          <section className="card">
            <h2>Assessment history</h2>

            {historyRows.length > 0 ? (
              historyRows.map((item) => (
                <div
                  className="historyRow"
                  key={item.id}
                >
                  {item.created_at
                    ? new Date(
                        item.created_at
                      ).toLocaleString()
                    : "Unknown date"}{" "}
                  —{" "}
                  <b>
                    {item.risk_label}
                  </b>{" "}
                  —{" "}
                  {Math.round(
                    Number(
                      item.risk_probability ||
                        0
                    ) * 100
                  )}
                  % — score{" "}
                  {item.health_score}
                </div>
              ))
            ) : (
              <p className="muted">
                No assessments yet.
              </p>
            )}
          </section>
        )}

        {tab === "doctors" && (
          <Care risk={result} />
        )}

        {message && (
          <p className="danger">
            {message}
          </p>
        )}

        {toast && (
          <Toast
            message={toast}
            onClose={() => setToast("")}
          />
        )}
      </>
    </Layout>
  );
}

/* =========================================================
   LAYOUT
========================================================= */

type LayoutProps = {
  children: React.ReactNode;
  tab: string;
  setTab: React.Dispatch<
    React.SetStateAction<string>
  >;
  logout: () => void;
  theme: string;
  setTheme: (t: string) => void;
};

function Layout({
  children,
  tab,
  setTab,
  logout,
  theme,
  setTheme,
}: LayoutProps) {
  const navigation = [
    ["assessment", "Assessment", Activity],
    [
      "tracking",
      "Daily Tracking",
      CalendarDays,
    ],
    ["family", "Family History", Users],
    [
      "medical",
      "Medical Records",
      FileText,
    ],
    [
      "whatif",
      "What-if",
      SlidersHorizontal,
    ],
    ["history", "History", HeartPulse],
    [
      "doctors",
      "Find Care",
      Stethoscope,
    ],
  ] as const;

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>
            Genetic Health Guardian
          </h1>

          <span className="muted">
            Patient workspace · preventive
            health awareness
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle theme={theme} setTheme={setTheme} />

          <button
            type="button"
            className="btn dark"
            onClick={logout}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main>
        <nav className="nav">
          {navigation.map(
            ([id, label, Icon]) => (
              <button
                type="button"
                className={
                  tab === id
                    ? "active"
                    : ""
                }
                key={id}
                onClick={() =>
                  setTab(id)
                }
              >
                <Icon size={15} />
                {label}
              </button>
            )
          )}
        </nav>

        {children}
      </main>
    </div>
  );
}

/* =========================================================
   AUTHENTICATION
========================================================= */

type AuthProps = {
  onDone: (role: string) => void;
};

function Auth({ onDone }: AuthProps) {
  const [mode, setMode] =
    useState<"login" | "register">(
      "login"
    );

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [name, setName] =
    useState("");

  const [role, setRole] =
    useState("patient");

  const [license, setLicense] =
    useState("");

  const [specialization, setSpecialization] =
    useState("");

  const [error, setError] =
    useState("");

  async function submit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    try {
      let response: any;

      if (mode === "login") {
        response = await login({
          email,
          password,
        });
      } else {
        response = await register({
          email,
          password,
          full_name: name,
          role,

          license_number:
            role === "doctor"
              ? license
              : null,

          specialization:
            role === "doctor"
              ? specialization
              : null,
        });
      }

      if (!response?.access_token) {
        throw new Error(
          "Authentication succeeded but no access token was returned by the server."
        );
      }

      const accountRole =
        response.role || role;

      localStorage.setItem(
        "token",
        response.access_token
      );

      localStorage.setItem(
        "role",
        accountRole
      );

      onDone(accountRole);
    } catch (error: any) {
      setError(
        error?.message ||
          "Authentication failed."
      );
    }
  }

  const switchMode = () => {
    setError("");

    setMode((previous) =>
      previous === "login"
        ? "register"
        : "login"
    );
  };

  return (
    <div className="app auth">
      <form
        className="card authCard"
        onSubmit={submit}
      >
        <div className="brand">
          <ShieldCheck />

          <h1>
            Genetic Health Guardian
          </h1>
        </div>

        <p className="muted">
          Preventive risk awareness +
          personalized lifestyle planning.
        </p>

        {mode === "register" && (
          <>
            <label className="label">
              Full name
            </label>

            <input
              className="input"
              value={name}
              onChange={(event) =>
                setName(
                  event.target.value
                )
              }
              required
            />

            <label className="label">
              Account type
            </label>

            <select
              className="input"
              value={role}
              onChange={(event) =>
                setRole(
                  event.target.value
                )
              }
            >
              <option value="patient">
                Patient
              </option>

              <option value="doctor">
                Doctor
              </option>
            </select>

            {role === "doctor" && (
              <>
                <label className="label">
                  Medical licence number
                </label>

                <input
                  className="input"
                  value={license}
                  onChange={(event) =>
                    setLicense(
                      event.target.value
                    )
                  }
                  required
                />

                <label className="label">
                  Specialization
                </label>

                <input
                  className="input"
                  value={specialization}
                  onChange={(event) =>
                    setSpecialization(
                      event.target.value
                    )
                  }
                  required
                />
              </>
            )}
          </>
        )}

        <label className="label">
          Email
        </label>

        <input
          className="input"
          type="email"
          value={email}
          onChange={(event) =>
            setEmail(
              event.target.value
            )
          }
          required
        />

        <label className="label">
          Password
        </label>

        <input
          className="input"
          type="password"
          value={password}
          onChange={(event) =>
            setPassword(
              event.target.value
            )
          }
          required
          minLength={8}
        />

        {error && (
          <p className="danger">
            {error}
          </p>
        )}

        <button
          className="btn primary full"
          type="submit"
        >
          {mode === "login"
            ? "Sign in"
            : "Create account"}
        </button>

        <button
          className="btn dark full"
          type="button"
          onClick={switchMode}
        >
          {mode === "login"
            ? "Create account"
            : "Back to sign in"}
        </button>
      </form>
    </div>
  );
}

/* =========================================================
   DOCTOR
========================================================= */

function Doctor({
  logout,
  theme,
  setTheme,
}: {
  logout: () => void;
  theme: string;
  setTheme: (t: string) => void;
}) {
  const [info, setInfo] =
    useState<any>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    api("/doctors/me")
      .then((data: any) => {
        setInfo(data);
      })
      .catch(() => {
        setInfo(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>
            Genetic Health Guardian
          </h1>

          <span className="muted">
            Doctor workspace
          </span>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <ThemeToggle theme={theme} setTheme={setTheme} />

          <button
            type="button"
            className="btn dark"
            onClick={logout}
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main>
        <section className="card">
          <h2>
            Professional workspace
          </h2>

          {loading ? (
            <p className="muted">
              Loading profile…
            </p>
          ) : info ? (
            <>
              <p>
                Licence:{" "}
                <b>
                  {info.license_number ||
                    "Not provided"}
                </b>
              </p>

              <p>
                Specialization:{" "}
                <b>
                  {info.specialization ||
                    "Not provided"}
                </b>
              </p>

              <span className="pill">
                {info.verification_status ||
                  "Pending verification"}
              </span>

              <p className="muted gapTop">
                Production verification should
                be connected to the appropriate
                medical registry or hospital
                administration. This demo never
                invents official verification.
              </p>
            </>
          ) : (
            <p className="muted">
              Unable to load doctor profile.
            </p>
          )}
        </section>

        <section className="card">
          <h2>
            Consent-first collaboration
          </h2>

          <p className="muted">
            Patients should explicitly choose
            what they share. A future production
            workflow can expose shared assessments
            and record summaries only after
            consent.
          </p>
        </section>
      </main>
    </div>
  );
}

/* =========================================================
   THEME
========================================================= */

function useTheme() {
  const [theme, setTheme] = useState<string>(
    () => localStorage.getItem("ghg_theme") || "dark"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ghg_theme", theme);
  }, [theme]);

  return [theme, setTheme] as const;
}

function ThemeToggle({
  theme,
  setTheme,
  floating,
}: {
  theme: string;
  setTheme: (t: string) => void;
  floating?: boolean;
}) {
  return (
    <button
      type="button"
      className={`themeToggle${floating ? " floating" : ""}`}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      aria-label="Toggle theme"
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}

/* =========================================================
   APP
========================================================= */

function App() {
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [theme, setTheme] = useTheme();

  const logout = () => {
    localStorage.clear();
    setRole(null);
  };

  if (!role) {
    return (
      <>
        <ThemeToggle theme={theme} setTheme={setTheme} floating />
        <Auth onDone={setRole} />
      </>
    );
  }

  return role === "doctor" ? (
    <Doctor logout={logout} theme={theme} setTheme={setTheme} />
  ) : (
    <Patient logout={logout} theme={theme} setTheme={setTheme} />
  );
}

/* =========================================================
   ROOT
========================================================= */

const rootElement =
  document.getElementById("root");

if (!rootElement) {
  throw new Error(
    "Root element #root was not found."
  );
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);