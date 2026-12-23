import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const mirrors = [
  'https://distro.ibiblio.org/tinycorelinux/',
  'https://mirrors.dotsrc.org/tinycorelinux/',
].map((host) => host + '16.x/x86/');
const bios = ['https://raw.githubusercontent.com/copy/v86/3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios/'];
const downloads = [
  [mirrors, 'release/TinyCore-16.2.iso', 'f26ca71a1bb8534ebad65a5df844d6adc4aba7252910186bef8623d86855db08'],
  [mirrors, 'tcz/fluff.tcz', '18cae8ef5b01a2321a0504d6e890a103ded26da4ff119a3781d2e4ba9ea036bc'],
  [mirrors, 'tcz/flwm_topside.tcz', '9d2488679263eba77c0935665a9d941d2c479474e42e37acbf5a82fef90418b1'],
  [bios, 'seabios.bin', '73e3f359102e3a9982c35fce98eb7cd08f18303ac7f1ba6ebfbe6cdc1c244d98'],
  [bios, 'vgabios.bin', 'a4bc0d80cc3ca028c73dafa8fee396b8d054ce87ebd8abfbd31b06b437607880'],
];
const curl = promisify(execFile);

async function verifiedFile([bases, file, expected]) {
  const name = file.split('/').pop();
  const path = '.vm-input/' + name;
  const valid = (data) => createHash('sha256').update(data).digest('hex') === expected;
  if (existsSync(path)) {
    const cached = readFileSync(path);
    if (valid(cached)) return [name, cached];
  }
  for (const base of bases) {
    try {
      const { stdout } = await curl(
        'curl',
        ['-fsSL', '--retry', '2', '--max-time', '90', '--proto', '=https', base + file],
        { encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 },
      );
      if (!valid(stdout)) throw new Error('Unexpected SHA-256');
      writeFileSync(path, stdout);
      return [name, stdout];
    } catch (error) {
      console.warn(base + file, error.message);
    }
  }
  throw new Error(
    'Could not obtain the pinned copy of ' +
      name +
      '. Check the mirrors or supply the original in .vm-input/.',
  );
}

export async function inputs() {
  mkdirSync('.vm-input', { recursive: true });
  const data = new Map(await Promise.all(downloads.map(verifiedFile)));
  return (name) => data.get(name);
}
