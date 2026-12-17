// Embed the app icon and version info into the Windows .exe without needing Wine.
const fs = require('fs');
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const ResEdit = await import('resedit');
  const PE = await import('pe-library');
  const { NtExecutable, NtExecutableResource } = PE;
  const { Resource, Data } = ResEdit;
  const exeName = `${context.packager.appInfo.productFilename}.exe`;
  const exePath = path.join(context.appOutDir, exeName);
  const exe = NtExecutable.from(fs.readFileSync(exePath));
  const res = NtExecutableResource.from(exe);
  const iconFile = Data.IconFile.from(fs.readFileSync(path.join(__dirname, '..', 'build', 'icon.ico')));
  const groups = Resource.IconGroupEntry.fromEntries(res.entries);
  const groupId = groups.length ? groups[0].id : 1;
  const lang = groups.length ? groups[0].lang : 1033;
  Resource.IconGroupEntry.replaceIconsForResource(res.entries, groupId, lang, iconFile.icons.map((i) => i.data));
  const vi = Resource.VersionInfo.fromEntries(res.entries)[0];
  if (vi) {
    const v = context.packager.appInfo.version.split('.').map(Number);
    vi.setFileVersion(v[0], v[1], v[2], 0);
    vi.setProductVersion(v[0], v[1], v[2], 0);
    const langs = vi.getAllLanguagesForStringValues();
    const l = langs.length ? langs[0] : { lang: 1033, codepage: 1200 };
    vi.setStringValues(l, {
      FileDescription: 'Photo Layout Studio', ProductName: 'Photo Layout Studio', CompanyName: 'Photo Layout Studio',
      LegalCopyright: 'Photo Layout Studio', OriginalFilename: exeName, InternalName: 'Photo Layout Studio',
      FileVersion: context.packager.appInfo.version, ProductVersion: context.packager.appInfo.version,
    });
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
  console.log('  • embedded icon and version info into', exeName);
};
