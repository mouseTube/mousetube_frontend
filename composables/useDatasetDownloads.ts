// What the page of a dataset and the list of datasets share: the files that go with a recording on
// its repository (images, analyses), and the zips, for signed-in users only so that robots do not take them.
import axios from 'axios';
import { token } from '@/composables/useAuth';

export interface RecordFile {
  name: string;
  size: number | null;
  url: string;
}
export interface RecordInfo {
  loading: boolean;
  error: string;
  record: string;
  files: RecordFile[];
}

export const onZenodo = (file: { link?: string | null }) =>
  /^https?:\/\/(sandbox\.)?zenodo\.org\//.test(file.link || '');

export const formatSize = (bytes?: number | null) => {
  if (!bytes) return '';
  if (bytes < 1024 ** 2) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
};

export function useDatasetDownloads() {
  const apiBaseUrl = useApiBaseUrl();
  const signedIn = computed(() => !!token.value);

  // --- the files of the Zenodo record of a file: shown to everybody ---
  const records = ref<Record<number, RecordInfo>>({});
  const loadRecord = async (file: { id: number }) => {
    records.value[file.id] = { loading: true, error: '', record: '', files: [] };
    try {
      const { data } = await axios.get(`${apiBaseUrl}/file/${file.id}/zenodo-files/`);
      records.value[file.id] = {
        loading: false,
        error: '',
        record: data.record,
        files: data.files,
      };
    } catch (error: any) {
      const busy = error?.response?.status === 429;
      records.value[file.id] = {
        loading: false,
        error: busy
          ? 'Too many requests, try again in a minute.'
          : 'The list of files could not be read from Zenodo.',
        record: '',
        files: [],
      };
    }
  };

  // the files that go with a recording: the record without the recording itself
  const othersOf = (file: { id: number; name: string }) =>
    (records.value[file.id]?.files ?? []).filter((other) => other.name !== file.name);

  // --- the zips ---
  const downloading = ref<Record<string, boolean>>({});
  const notice = ref({ shown: false, text: '', color: 'success' });
  const say = (text: string, color = 'success') => {
    notice.value = { shown: true, text, color };
  };
  // a zip for a signed-in user: the server checks it and gives an address valid two minutes (a link
  // cannot carry the token of the login), then the browser downloads it
  const startZip = async (path: string, busy: string, what: string, body: object = {}) => {
    downloading.value[busy] = true;
    try {
      const { data } = await axios.post(`${apiBaseUrl}${path}`, body, {
        headers: { Authorization: `Bearer ${token.value}` },
      });
      window.location.assign(`${apiBaseUrl}${path}?token=${encodeURIComponent(data.token)}`);
      const elsewhere = data.left_out
        ? ` ${data.left_out} file${data.left_out === 1 ? ' is' : 's are'} hosted elsewhere and not in the zip.`
        : '';
      say(
        `Download started: ${data.files} files${data.bytes ? `, ${formatSize(data.bytes)}` : ''}.${elsewhere}`
      );
    } catch (error: any) {
      const code = error?.response?.status;
      say(
        error?.response?.data?.detail ||
          (code === 401 ? `Sign in to download the ${what}.` : 'The download could not start.'),
        'error'
      );
    } finally {
      setTimeout(() => (downloading.value[busy] = false), 3000);
    }
  };
  // `sound`: the recordings only; `all`: every file of their Zenodo records (images and analyses too)
  const downloadDataset = (dataset: { id: number }, scope: 'sound' | 'all') =>
    startZip(`/dataset/${dataset.id}/download/`, `dataset:${dataset.id}`, 'dataset', { scope });
  const downloadRecord = (file: { id: number }) =>
    startZip(`/file/${file.id}/record-download/`, `record:${file.id}`, 'record');

  return {
    signedIn,
    records,
    loadRecord,
    othersOf,
    downloading,
    notice,
    downloadDataset,
    downloadRecord,
  };
}
