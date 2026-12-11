"""Plot the actual activity windows from the export, caption, cache and trainer receipts."""
from datetime import datetime, timedelta
import json
from pathlib import Path
from zoneinfo import ZoneInfo

import matplotlib
matplotlib.use('Agg')
import matplotlib.dates as mdates
import matplotlib.pyplot as plt


HERE = Path(__file__).resolve().parent
READS = HERE / 'private/drive-reads'
OLD = HERE.parent / 'photo-diffusion/private'
PUBLIC = HERE.parents[1] / 'assets/data/photo-lora'
EASTERN = ZoneInfo('America/New_York')


def json_file(path):
    return json.loads(path.read_text())


def lines(path):
    with path.open() as source:
        return [json.loads(line) for line in source]


def timestamp(text):
    return datetime.fromisoformat(text.replace('Z', '+00:00')).astimezone(EASTERN)


def main():
    crop = json_file(OLD / 'dataset/summary.json')
    export_end = timestamp(crop['created_utc'])
    captions = lines(HERE / 'private/captions/captions.jsonl')
    times = sorted(timestamp(record['time_utc']) for record in captions)
    first_train = max(READS.glob('*events-20261210T060347.jsonl'), key=lambda p: p.stat().st_size)
    groups = {}
    def add(label, begin, end):
        groups.setdefault(label, []).append((begin, end))
    add('Photos export', export_end - timedelta(seconds=crop['elapsed_seconds']), export_end)
    add('Unconditional U-Net', timestamp(json_file(OLD/'run-record.json')['trainer_started_utc']),
        timestamp(json_file(OLD/'pivot-to-prompt-finetuning.json')['archived_unconditional_run']['result_utc']))
    add('Terra captions', times[0], times[-1])
    for name, paths in [('Frozen feature cache', [READS/'early-preprocessing.jsonl', READS/'full-preprocessing.jsonl']),
                        ('Ming LoRA training', [first_train, READS/'final-events-20261210T210056.jsonl'])]:
        for path in paths:
            records = lines(path)
            add(name, timestamp(records[0]['time_utc']), timestamp(records[-1]['time_utc']))
    plt.rcParams.update({'font.size':10, 'svg.fonttype':'none', 'svg.hashsalt':'photo-lora-timeline'})
    fig, axis = plt.subplots(figsize=(9.5, 3), layout='constrained')
    for y, (label, spans) in enumerate(groups.items()):
        color = ['#396f65','#ab6c45','#ae8530','#508779','#26574c'][y]
        for begin, end in spans:
            axis.plot([begin, end], [y, y], lw=8, color=color, solid_capstyle='butt')
            axis.scatter([begin, end], [y, y], s=20, color=color, zorder=3)
    axis.set_yticks(range(len(groups)), labels=list(groups))
    axis.set_ylim(len(groups)-0.35, -0.65)
    axis.xaxis.set_major_locator(mdates.HourLocator(byhour=[0,12],tz=EASTERN))
    axis.xaxis.set_major_formatter(mdates.DateFormatter('%b %d\n%H:%M',tz=EASTERN))
    axis.grid(axis='x', alpha=.22)
    axis.set_xlabel('Local time in New York, December 2026')
    axis.spines[['top','right','left']].set_visible(False)
    axis.tick_params(axis='y', length=0)
    fig.savefig(PUBLIC/'timeline.svg',bbox_inches='tight',metadata={'Date':None})
    plt.close(fig)
    result = {key:[[a.isoformat(),b.isoformat()] for a,b in spans] for key,spans in groups.items()}
    (PUBLIC/'timeline.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result,indent=2))


if __name__ == '__main__':
    main()
