"""NPC voices (#74): the vendors' greetings and the champions' lines, cloned with Qwen3-TTS in a local ComfyUI.

  python -I tools/voices.py <lines.json> [--force] [id ...]

<lines.json> is `VOICE_LINES` (src/audio/voiceLines.ts) as JSON: [{id, text, voice}]. Each line not recorded yet with
its current words (assets/sfx/voice/voices.json) is sent to ComfyUI (COMFY_URL, default http://127.0.0.1:8188) with
the voice-clone workflow (VOICE_WF, default C:/Users/Admin/Videos/yt/qwen3tts_1.7B_voiceclone.json), its reference
voice by `voice`, then made into a quiet-normalised mono mp3 by ffmpeg: assets/sfx/voice/<id>.mp3. The manifest keeps
the text each recording says, so the game stays silent for a line whose words have changed since.
"""
import copy, json, os, subprocess, sys, tempfile, time, urllib.parse, urllib.request

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(GAME, 'assets', 'sfx', 'voice')
MANIFEST = os.path.join(OUT, 'voices.json')
API = os.environ.get('COMFY_URL', 'http://127.0.0.1:8188')
WF = os.environ.get('VOICE_WF', 'C:/Users/Admin/Videos/yt/qwen3tts_1.7B_voiceclone.json')
# reference voices in ComfyUI's input folder: the vendors speak with the British one, the champions with the narrator's
REFS = {'vendor': 'lektor british en-GB.mpeg', 'champion': 'lektor probka.mpeg'}


def post(path, body):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode(), headers={'content-type': 'application/json'})
    return json.load(urllib.request.urlopen(req))


def get(path):
    return urllib.request.urlopen(API + path).read()


def record(line, workflow, seed):
    wf = copy.deepcopy(workflow)
    wf['1']['inputs']['target_text'] = line['text']
    wf['1']['inputs']['seed'] = seed
    wf['5']['inputs']['audio'] = REFS[line['voice']]
    wf['3']['inputs']['filename_prefix'] = f"audio/folded_glory_{line['id']}"
    wf.pop('2', None)
    answer = post('/prompt', {'prompt': wf, 'client_id': 'folded-glory-voices'})
    pid = answer.get('prompt_id')
    if not pid:
        raise RuntimeError(json.dumps(answer)[:800])
    while True:
        time.sleep(1)
        entry = json.loads(get(f'/history/{pid}')).get(pid)
        if not entry:
            continue
        if entry.get('status', {}).get('status_str') == 'error':
            raise RuntimeError(json.dumps(entry['status'].get('messages'))[:800])
        audio = entry.get('outputs', {}).get('3', {}).get('audio')
        if audio:
            a = audio[0]
            return get('/view?' + urllib.parse.urlencode({'filename': a['filename'], 'subfolder': a['subfolder'], 'type': a['type']}))


def speech_end(path, text):
    """where the line ends: the first pause of 0.35 s or more after about 80% of its expected length (0.4 s a word),
    so the babble a TTS model sometimes adds after the words is cut off"""
    expected = 0.6 + 0.4 * len(text.split())
    log = subprocess.run(['ffmpeg', '-i', path, '-af', 'silencedetect=n=-40dB:d=0.35', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(l.split('silence_start: ')[1]) for l in log.splitlines() if 'silence_start: ' in l]
    after = [s for s in starts if s >= 0.8 * expected]
    return after[0] + 0.15 if after else None


def main():
    args = sys.argv[1:]
    force = '--force' in args
    args = [a for a in args if a != '--force']
    lines = json.load(open(args[0], encoding='utf-8'))
    only = set(args[1:])
    workflow = json.load(open(WF, encoding='utf-8'))
    os.makedirs(OUT, exist_ok=True)
    manifest = {m['id']: m for m in (json.load(open(MANIFEST, encoding='utf-8')) if os.path.exists(MANIFEST) else [])}
    for n, line in enumerate(lines):
        if only and line['id'] not in only:
            continue
        if not force and manifest.get(line['id'], {}).get('text') == line['text']:
            continue
        raw = record(line, workflow, int(os.environ.get('VOICE_SEED', '7400')) + n)
        with tempfile.NamedTemporaryFile(suffix='.flac', delete=False) as f:
            f.write(raw)
        dst = os.path.join(OUT, f"{line['id']}.mp3")
        end = speech_end(f.name, line['text'])
        cut = ['-t', f'{end:.2f}'] if end else []
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, *cut, '-ac', '1', '-ar', '44100',
                               '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-18:TP=-2',
                               '-b:a', '96k', dst])
        os.unlink(f.name)
        manifest[line['id']] = {'id': line['id'], 'text': line['text']}
        json.dump(sorted(manifest.values(), key=lambda m: m['id']), open(MANIFEST, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('VOICE', line['id'], os.path.getsize(dst), flush=True)


if __name__ == '__main__':
    main()
