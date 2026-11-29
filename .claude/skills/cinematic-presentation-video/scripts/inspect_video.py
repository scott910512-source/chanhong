"""Read local video metadata and optionally save a nine-frame contact sheet."""

import argparse
import json
import math
import subprocess
from pathlib import Path


def probe(source: Path) -> dict:
    result = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries",
            "format=duration:stream=index,codec_type,codec_name,width,height,"
            "avg_frame_rate,nb_frames,duration,pix_fmt:stream_disposition=attached_pic",
            "-of", "json", str(source),
        ],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    return json.loads(result.stdout)


def duration_seconds(*values) -> float | None:
    for value in values:
        try:
            seconds = float(value)
        except (TypeError, ValueError):
            continue
        if math.isfinite(seconds) and seconds > 0:
            return seconds
    return None


def save_contact_sheet(source: Path, output: Path, report: dict) -> None:
    frame_count = report["frame_count"]
    if frame_count:
        positions = sorted({round((frame_count - 1) * index / 8) for index in range(9)})
        expression = "+".join(f"eq(n,{index})" for index in positions)
        sampler = f"select='{expression}'"
    elif report["video_duration_seconds"]:
        sampler = f"fps={9 / report['video_duration_seconds']:.8f}"
    else:
        raise ValueError("The video has no frame count or duration for sampling.")

    filters = (
        f"{sampler},scale=480:270:force_original_aspect_ratio=decrease:force_divisible_by=2,"
        "pad=480:270:(ow-iw)/2:(oh-ih)/2:color=0x171717,"
        "tile=3x3:padding=4:margin=4:color=white"
    )
    subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin", "-n",
            "-i", str(source), "-map", f"0:{report['video_stream_index']}",
            "-filter_threads", "1", "-vf", filters,
            "-frames:v", "1", "-threads", "1", "-update", "1", str(output),
        ],
        check=True,
        capture_output=True,
    )
    if not output.is_file():
        raise ValueError("No contact sheet was written. Check for decodable video frames.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Local media file")
    parser.add_argument("--contact-sheet", type=Path, help="New PNG or JPEG file")
    args = parser.parse_args()

    source = args.source.resolve()
    if not source.is_file():
        parser.error("Provide the path to an existing local media file.")

    try:
        metadata = probe(source)
        streams = metadata.get("streams", [])
        video = next(
            (
                stream for stream in streams
                if stream.get("codec_type") == "video"
                and stream.get("disposition", {}).get("attached_pic") != 1
            ),
            None,
        )
        if video is None:
            raise ValueError("The input has no playable video stream.")

        raw_count = str(video.get("nb_frames", ""))
        container_duration = metadata.get("format", {}).get("duration")
        report = {
            "video_stream_index": video["index"],
            "width": video.get("width"),
            "height": video.get("height"),
            "average_frame_rate": video.get("avg_frame_rate"),
            "duration_seconds": duration_seconds(container_duration, video.get("duration")),
            "video_duration_seconds": duration_seconds(video.get("duration"), container_duration),
            "frame_count": int(raw_count) if raw_count.isdecimal() else None,
            "video_codec": video.get("codec_name"),
            "pixel_format": video.get("pix_fmt"),
            "audio_tracks": sum(s.get("codec_type") == "audio" for s in streams),
        }
        if args.contact_sheet:
            output = args.contact_sheet.resolve()
            if output.suffix.lower() not in {".png", ".jpg", ".jpeg"}:
                raise ValueError("Use a PNG or JPEG filename for the contact sheet.")
            if output.exists():
                raise ValueError("Choose a new filename for the contact sheet.")
            save_contact_sheet(source, output, report)
            report["contact_sheet"] = str(output)

        print(json.dumps(report, ensure_ascii=False, indent=2))
    except FileNotFoundError:
        parser.exit(1, "Install ffprobe and, for contact sheets, ffmpeg.\n")
    except subprocess.CalledProcessError as error:
        parser.exit(1, f"{error.cmd[0]} failed with exit code {error.returncode}.\n")
    except ValueError as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
