import json
import os
import subprocess
import time

from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from operations.dbt_monitor import execute_dbt


PROJECT_ROOT = Path(__file__).resolve().parents[1]

RUNS_DIR = PROJECT_ROOT / "data" / "operations" / "runs"


STAGES = [
    (
        "nasa_ingestion",
        ["python", "-m", "ingestion.pipeline"],
        PROJECT_ROOT,
    ),
    (
        "horizons_trajectories",
        ["python", "-m", "ingestion.trajectory_pipeline"],
        PROJECT_ROOT,
    ),
    (
        "encounter_ingestion",
        ["python", "-m", "ingestion.encounters"],
        PROJECT_ROOT,
    ),
    (
        "dbt_build",
        [
            "dbt",
            "build",
            "--profiles-dir",
            ".",
            "--vars",
            '{"historical_encounters": true, "explorer_catalog": true}',
        ],
        PROJECT_ROOT / "transformation",
    ),
    (
        "data_export",
        ["python", "-m", "serving.export"],
        PROJECT_ROOT,
    ),
    (
        "export_validation",
        ["python", "-m", "serving.validate"],
        PROJECT_ROOT,
    ),
    (
        "encounter_export",
        ["python", "-m", "serving.encounters"],
        PROJECT_ROOT,
    ),
    (
        "explorer_catalog",
        ["python", "-m", "serving.explorer_catalog"],
        PROJECT_ROOT,
    ),
    (
        "frontend_build",
        [
            "npm",
            "run",
            "build",
            "--",
            "--base=/Asteroid-Observatory/",
        ],
        PROJECT_ROOT / "frontend",
    ),
]


def utc_now():

    return datetime.now(timezone.utc).isoformat()


def save_run(run, output_path):

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    temporary_path = output_path.with_suffix(".tmp")

    with temporary_path.open(
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            run,
            file,
            indent=2,
            ensure_ascii=False,
            allow_nan=False,
        )

    temporary_path.replace(output_path)


def run_pipeline(stages=STAGES, runs_dir=RUNS_DIR):

    run_id = str(uuid4())

    output_path = runs_dir / f"{run_id}.json"

    pipeline_start = time.perf_counter()

    run = {
        "schema_version": 2,
        "run_id": run_id,
        "status": "RUNNING",
        "environment": (
            "github_actions"
            if os.getenv("GITHUB_ACTIONS") == "true"
            else "local"
        ),
        "github_run_id": os.getenv("GITHUB_RUN_ID"),
        "github_run_attempt": os.getenv(
            "GITHUB_RUN_ATTEMPT"
        ),
        "trigger": os.getenv(
            "GITHUB_EVENT_NAME",
            "manual",
        ),
        "started_at": utc_now(),
        "finished_at": None,
        "duration_seconds": None,
        "failed_stage": None,
        "stages": [
            {
                "stage_name": name,
                "status": "PENDING",
                "started_at": None,
                "finished_at": None,
                "duration_seconds": None,
                "exit_code": None,
                "error_type": None,
            }
            for name, _, _ in stages
        ],
    }

    save_run(run, output_path)

    try:

        for index, (name, command, cwd) in enumerate(
            stages
        ):

            stage = run["stages"][index]

            stage_start = time.perf_counter()

            stage["status"] = "RUNNING"

            stage["started_at"] = utc_now()

            save_run(run, output_path)

            print(
                f"\n=== {name.upper()} ===",
                flush=True,
            )

            try:

                if name == "dbt_build":

                    execute_dbt(
                        command,
                        cwd,
                        stage,
                    )

                else:

                    subprocess.run(
                        command,
                        cwd=cwd,
                        check=True,
                    )

                stage["status"] = "SUCCESS"
                stage["exit_code"] = 0

            except (
                subprocess.CalledProcessError,
                OSError,
                KeyboardInterrupt,
            ) as error:

                stage["status"] = "FAILED"

                stage["exit_code"] = getattr(
                    error,
                    "returncode",
                    None,
                )

                stage["error_type"] = type(
                    error
                ).__name__

                run["failed_stage"] = name

                raise

            finally:

                stage["finished_at"] = utc_now()

                stage["duration_seconds"] = round(
                    time.perf_counter() - stage_start,
                    3,
                )

                save_run(run, output_path)

            print(
                f"PASS | {name} | "
                f"{stage['duration_seconds']} seconds",
                flush=True,
            )

        run["status"] = "SUCCESS"

    except BaseException:

        run["status"] = "FAILED"

        for stage in run["stages"]:

            if stage["status"] == "PENDING":

                stage["status"] = "SKIPPED"

        raise

    finally:

        run["finished_at"] = utc_now()

        run["duration_seconds"] = round(
            time.perf_counter() - pipeline_start,
            3,
        )

        save_run(run, output_path)

        print(
            f"\nPipeline status: {run['status']}",
            flush=True,
        )

        print(
            f"Execution archive: {output_path}",
            flush=True,
        )

    return output_path


if __name__ == "__main__":

    run_pipeline()