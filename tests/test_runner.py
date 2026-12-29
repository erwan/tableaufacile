"""The ./etiquettes launcher must stay in sync with pyproject.toml."""

import re
import subprocess
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "etiquettes"
PYPROJECT = ROOT / "pyproject.toml"

PEP723_BLOCK = re.compile(r"^# /// script$\n(?P<body>(^#.*$\n)+)^# ///$", re.MULTILINE)


def _script_metadata() -> dict:
    """Parse the PEP 723 inline metadata block out of the launcher."""
    match = PEP723_BLOCK.search(SCRIPT.read_text(encoding="utf-8"))
    assert match, "no PEP 723 metadata block found in ./etiquettes"
    toml = "".join(
        line[2:] if line.startswith("# ") else line[1:]
        for line in match.group("body").splitlines(keepends=True)
    )
    return tomllib.loads(toml)


def _project() -> dict:
    return tomllib.loads(PYPROJECT.read_text(encoding="utf-8"))["project"]


def test_launcher_exists_and_is_executable():
    assert SCRIPT.is_file()
    assert SCRIPT.stat().st_mode & 0o111, "./etiquettes is not executable"


def test_launcher_dependencies_match_pyproject():
    assert _script_metadata()["dependencies"] == _project()["dependencies"]


def test_launcher_requires_python_matches_pyproject():
    assert _script_metadata()["requires-python"] == _project()["requires-python"]


def test_launcher_runs_from_the_checkout(tmp_path):
    """The sys.path shim must find src/etiquettes without an install."""
    out = tmp_path / "p.pdf"
    sample = ROOT / "sample.yaml"
    result = subprocess.run(
        [sys.executable, str(SCRIPT), str(sample), "-o", str(out)],
        capture_output=True,
        text=True,
        cwd=tmp_path,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    assert out.is_file()
