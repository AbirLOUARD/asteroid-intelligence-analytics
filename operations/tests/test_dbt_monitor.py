import json
import subprocess
import tempfile
import unittest

from pathlib import Path
from unittest.mock import patch

from operations.dbt_monitor import collect_test_results
from operations.runner import run_pipeline


def write_artifact(directory):

    artifact = {
        "metadata": {
            "invocation_id": "unit-test",
            "dbt_version": "1.12.8",
        },
        "results": [
            {
                "unique_id": "test.asteroid.test_pass",
                "status": "pass",
                "execution_time": 0.1,
                "failures": 0,
            },
            {
                "unique_id": "test.asteroid.test_fail",
                "status": "fail",
                "execution_time": 0.2,
                "failures": 5,
            },
            {
                "unique_id": "test.asteroid.test_skipped",
                "status": "skipped",
                "execution_time": 0,
                "failures": None,
            },
            {
                "unique_id": "model.asteroid.dim_asteroid",
                "status": "success",
                "execution_time": 0.3,
            },
        ],
    }

    path = Path(directory) / "run_results.json"

    path.write_text(json.dumps(artifact))


class TestDBTMonitor(unittest.TestCase):

    def test_quality_summary(self):

        with tempfile.TemporaryDirectory() as directory:

            write_artifact(directory)

            report = collect_test_results(
                Path(directory)
            )

            self.assertEqual(
                report["artifact_status"],
                "AVAILABLE",
            )

            self.assertEqual(
                report["total_tests"],
                3,
            )

            self.assertEqual(
                report["summary"]["PASS"],
                1,
            )

            self.assertEqual(
                report["summary"]["FAIL"],
                1,
            )

            self.assertEqual(
                report["summary"]["SKIPPED"],
                1,
            )

            self.assertEqual(
                report["pass_rate_pct"],
                50.0,
            )

            failed = next(
                test
                for test in report["tests"]
                if test["status"] == "FAIL"
            )

            self.assertEqual(
                failed["affected_rows"],
                5,
            )

    def test_missing_artifact(self):

        with tempfile.TemporaryDirectory() as directory:

            report = collect_test_results(
                Path(directory)
            )

            self.assertEqual(
                report["artifact_status"],
                "UNAVAILABLE",
            )

            self.assertIsNone(
                report["pass_rate_pct"]
            )

    def test_invalid_artifact(self):

        with tempfile.TemporaryDirectory() as directory:

            path = (
                Path(directory)
                / "run_results.json"
            )

            path.write_text("invalid json")

            report = collect_test_results(
                Path(directory)
            )

            self.assertEqual(
                report["artifact_status"],
                "UNAVAILABLE",
            )

    def test_failed_pipeline_preserves_quality_report(self):

        def simulate_dbt_failure(
            command,
            **kwargs,
        ):

            target_index = command.index(
                "--target-path"
            ) + 1

            write_artifact(
                command[target_index]
            )

            raise subprocess.CalledProcessError(
                1,
                command,
            )

        with tempfile.TemporaryDirectory() as directory:

            path = Path(directory)

            stages = [
                (
                    "dbt_build",
                    ["dbt", "build"],
                    path,
                ),
                (
                    "data_export",
                    ["python", "--version"],
                    path,
                ),
            ]

            with patch(
                "operations.dbt_monitor.subprocess.run",
                side_effect=simulate_dbt_failure,
            ):

                with self.assertRaises(
                    subprocess.CalledProcessError
                ):

                    run_pipeline(
                        stages,
                        path,
                    )

            archive = next(path.glob("*.json"))

            run = json.loads(
                archive.read_text()
            )

            self.assertEqual(
                run["status"],
                "FAILED",
            )

            self.assertEqual(
                run["failed_stage"],
                "dbt_build",
            )

            self.assertEqual(
                run["stages"][1]["status"],
                "SKIPPED",
            )

            quality = run["stages"][0][
                "data_quality"
            ]

            self.assertEqual(
                quality["summary"]["FAIL"],
                1,
            )


if __name__ == "__main__":

    unittest.main()
    