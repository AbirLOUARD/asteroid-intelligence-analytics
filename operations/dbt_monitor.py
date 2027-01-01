import json
import subprocess
import tempfile

from pathlib import Path


def collect_test_results(target_path):

    results_path = target_path / "run_results.json"

    try:

        with results_path.open(
            "r",
            encoding="utf-8",
        ) as file:

            artifact = json.load(file)

        raw_results = artifact["results"]

        metadata = artifact["metadata"]

        tests = []

        summary = {
            "PASS": 0,
            "FAIL": 0,
            "WARN": 0,
            "ERROR": 0,
            "SKIPPED": 0,
            "OTHER": 0,
        }

        for result in raw_results:

            unique_id = result["unique_id"]

            if not unique_id.startswith("test."):
                continue

            status = result["status"].upper()

            if status == "SKIP":
                status = "SKIPPED"

            summary_key = (
                status
                if status in summary
                else "OTHER"
            )

            summary[summary_key] += 1

            tests.append({
                "test_id": unique_id,
                "status": status,
                "execution_time_seconds": result.get(
                    "execution_time"
                ),
                "affected_rows": result.get(
                    "failures"
                ),
            })

        evaluated_tests = (
            summary["PASS"]
            + summary["FAIL"]
            + summary["WARN"]
        )

        pass_rate = (
            round(
                summary["PASS"]
                / evaluated_tests
                * 100,
                2,
            )
            if evaluated_tests > 0
            else None
        )

        return {
            "artifact_status": "AVAILABLE",
            "invocation_id": metadata.get(
                "invocation_id"
            ),
            "dbt_version": metadata.get(
                "dbt_version"
            ),
            "generated_at": metadata.get(
                "generated_at"
            ),
            "total_tests": len(tests),
            "evaluated_tests": evaluated_tests,
            "pass_rate_pct": pass_rate,
            "summary": summary,
            "tests": tests,
        }

    except (
        OSError,
        ValueError,
        KeyError,
        TypeError,
        AttributeError,
    ) as error:

        return {
            "artifact_status": "UNAVAILABLE",
            "error_type": type(error).__name__,
            "total_tests": None,
            "pass_rate_pct": None,
            "summary": None,
            "tests": [],
        }


def execute_dbt(command, cwd, stage):

    with tempfile.TemporaryDirectory(
        prefix="asteroid-dbt-"
    ) as directory:

        target_path = Path(directory)

        try:

            subprocess.run(
                [
                    *command,
                    "--target-path",
                    str(target_path),
                ],
                cwd=cwd,
                check=True,
            )

        finally:

            report = collect_test_results(
                target_path
            )

            stage["data_quality"] = report

            print(
                "\n=== DBT QUALITY REPORT ===",
                flush=True,
            )

            if report["artifact_status"] == "AVAILABLE":

                print(
                    f"Total tests: "
                    f"{report['total_tests']}"
                )

                for status, count in (
                    report["summary"].items()
                ):

                    print(f"{status}: {count}")

                print(
                    f"Pass rate: "
                    f"{report['pass_rate_pct']}%"
                )

            else:

                print(
                    "WARNING: dbt artifacts unavailable"
                )