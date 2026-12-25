"""Tests for hourly_merge.py. Run with: pytest"""

from pathlib import Path

import pandas as pd
import pytest

from hourly_merge import ExportError, main, merge_exports, read_export, report_day

HERE = Path(__file__).parent


def export(*rows):
    """Build a small export from (agent, queue, start, handled) rows."""
    columns = ["Agent", "Routing Profile", "StartInterval", "Contacts handled"]
    return pd.DataFrame(rows, columns=columns, dtype="object")


def test_sample_files_give_the_published_counts():
    frames = [read_export(HERE / name) for name in ("sample_hour1.csv", "sample_hour2.csv")]
    merged, summary = merge_exports(frames)
    assert (summary.rows_in, summary.repeats, summary.rows_out) == (3000, 1400, 1600)
    assert summary.updated == 25
    assert not merged.duplicated(["Agent", "Routing Profile", "StartInterval"]).any()


def test_latest_version_wins():
    old = export(("A1", "Billing", "2026-01-05T07:00", "2"))
    new = export(("A1", "Billing", "2026-01-05T07:00", "3"))
    merged, summary = merge_exports([old, new])
    assert merged["Contacts handled"].tolist() == ["3"]
    assert summary.updated == 1


def test_same_agent_in_two_queues_is_not_a_repeat():
    rows = export(("A1", "Billing", "2026-01-05T07:00", "2"), ("A1", "Orders", "2026-01-05T07:00", "2"))
    merged, summary = merge_exports([rows])
    assert len(merged) == 2
    assert summary.repeats == 0


def test_stray_spaces_and_blank_rows_are_cleaned():
    old = export(("A1", "Billing", "2026-01-05T07:00", "2"), (None, " ", None, None))
    new = export((" A1 ", "Billing", "2026-01-05T07:00", "2"))
    merged, summary = merge_exports([old, new])
    assert merged["Agent"].tolist() == ["A1"]
    assert (summary.blank, summary.repeats) == (1, 1)


def test_row_without_an_agent_stops_the_merge():
    with pytest.raises(ExportError, match="no agent"):
        merge_exports([export((None, "Billing", "2026-01-05T07:00", "2"))])


def test_changed_columns_stop_the_merge():
    old = export(("A1", "Billing", "2026-01-05T07:00", "2"))
    with pytest.raises(ExportError, match="Icon"):
        merge_exports([old, old.assign(Icon="x")])


def test_two_days_need_a_file_name():
    rows = export(("A1", "Billing", "2026-01-05T07:00", "2"), ("A1", "Billing", "2026-01-06T07:00", "2"))
    with pytest.raises(ExportError, match="2 days"):
        report_day(rows)


def test_failed_run_reports_an_error_and_writes_nothing(tmp_path):
    bad = tmp_path / "bad.csv"
    bad.write_text("Agent,Queue\nA1,Billing\n", encoding="utf-8")
    output = tmp_path / "out.csv"
    assert main([str(bad), "--output", str(output)]) == 1
    assert main([str(tmp_path / "missing.csv"), "--output", str(output)]) == 1
    assert not output.exists()
