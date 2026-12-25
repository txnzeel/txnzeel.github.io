"""Merge hourly agent-performance exports into one clean daily file.

Each export can repeat half hours that an earlier one already covered, sometimes
with updated figures. This script stacks the exports, tidies them, and keeps one
row for each agent, queue and half hour. The latest version wins.

Usage:
    python hourly_merge.py sample_hour1.csv sample_hour2.csv
    python hourly_merge.py earlier.csv later.csv --output merged.csv

List the files from oldest to newest: the order decides which version is kept.

This is a recreation written for a case study. The input checks, error messages
and tests go beyond the original script. All sample data is made up.
"""

from __future__ import annotations

import argparse
import logging
import sys
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

KEY = ["Agent", "Routing Profile", "StartInterval"]
SORT_BY = ["StartInterval", "Agent", "Routing Profile"]

log = logging.getLogger("hourly_merge")


class ExportError(ValueError):
    """An export cannot be merged safely."""


@dataclass(frozen=True)
class MergeSummary:
    rows_in: int
    blank: int      # rows with nothing in them
    repeats: int    # rows replaced by the same or a later version
    updated: int    # repeats whose figures had changed
    rows_out: int


def read_export(path: Path) -> pd.DataFrame:
    """Read one export as text, so IDs, percentages and times stay as they were."""
    try:
        # Only an empty cell counts as missing, so a real value such as "NA" survives.
        frame = pd.read_csv(path, dtype=str, keep_default_na=False, na_values=[""],
                            skip_blank_lines=False, encoding="utf-8-sig")
    except FileNotFoundError:
        raise ExportError(f"{path}: file not found") from None
    except (pd.errors.EmptyDataError, pd.errors.ParserError, UnicodeDecodeError) as error:
        raise ExportError(f"{path}: not a readable CSV ({error})") from error

    frame.columns = frame.columns.str.strip()
    missing = [column for column in KEY if column not in frame.columns]
    if missing:
        raise ExportError(f"{path}: missing column(s) {', '.join(missing)}")
    log.info("Read %s rows from %s", f"{len(frame):,}", path.name)
    return frame


def clean(frame: pd.DataFrame) -> pd.DataFrame:
    """Trim stray spaces and drop rows that hold nothing at all."""
    trimmed = frame.apply(lambda column: column.str.strip()).replace("", pd.NA)
    return trimmed.dropna(how="all")


def merge_exports(frames: list[pd.DataFrame]) -> tuple[pd.DataFrame, MergeSummary]:
    """Combine exports, oldest first, into one row per agent, queue and half hour."""
    columns = list(frames[0].columns)
    for frame in frames[1:]:
        if set(frame.columns) != set(columns):
            changed = sorted(set(frame.columns) ^ set(columns))
            raise ExportError(f"The exports have different columns: {', '.join(changed)}")

    stacked = pd.concat(frames, ignore_index=True)
    rows = clean(stacked)
    if rows.empty:
        raise ExportError("The exports contain no data rows")

    incomplete = int(rows[KEY].isna().any(axis=1).sum())
    if incomplete:
        raise ExportError(f"{incomplete} row(s) have no agent, queue or start time")

    # Exact copies go first, so any repeat still left is one whose figures changed.
    distinct = rows.drop_duplicates(keep="last")
    merged = distinct.drop_duplicates(subset=KEY, keep="last")
    merged = merged.sort_values(SORT_BY, ignore_index=True)

    return merged, MergeSummary(
        rows_in=len(stacked),
        blank=len(stacked) - len(rows),
        repeats=len(rows) - len(merged),
        updated=len(distinct) - len(merged),
        rows_out=len(merged),
    )


def report_day(frame: pd.DataFrame) -> str:
    """Return the one date the file covers, for its name."""
    days = sorted(frame["StartInterval"].str[:10].unique())
    if len(days) > 1:
        raise ExportError(f"The exports span {len(days)} days ({days[0]} to {days[-1]}). "
                          "Merge one day at a time, or name the file with --output")
    return days[0]


def save(frame: pd.DataFrame, path: Path) -> None:
    """Write to a temporary file first, so a failed run never leaves half a report."""
    partial = path.with_name(path.name + ".tmp")
    try:
        frame.to_csv(partial, index=False)
        partial.replace(path)
    finally:
        partial.unlink(missing_ok=True)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Merge hourly exports into one clean daily file.")
    parser.add_argument("exports", nargs="+", type=Path, help="CSV exports, oldest first")
    parser.add_argument("-o", "--output", type=Path, help="output file (default: <date in the data>.csv)")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(message)s")
    try:
        merged, summary = merge_exports([read_export(path) for path in args.exports])
        output = args.output or Path(f"{report_day(merged)}.csv")
        save(merged, output)
    except (ExportError, OSError) as error:
        log.error("%s", error)
        return 1

    log.info("Rows in: %s", f"{summary.rows_in:,}")
    if summary.blank:
        log.info("Blank rows removed: %s", f"{summary.blank:,}")
    log.info("Repeats removed: %s (%s had newer figures)", f"{summary.repeats:,}", f"{summary.updated:,}")
    log.info("Saved %s rows to %s", f"{summary.rows_out:,}", output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
