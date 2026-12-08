import {registerSupport} from './support-server';
import type { BbPluginApi } from '@get-bb/plugin-sdk';

export default function registerRussian(bb: BbPluginApi) {
  registerSupport(bb);
  bb.settings.define({
    rutezaEnabled: { type: 'boolean', label: 'Русский интерфейс', description: 'Переводить подписи и пояснения BB. При выключении возвращается исходный текст.', default: true },
    rutezaDictionary: { type: 'string', label: 'Дополнительные переводы', description: 'Объект JSON: английская фраза и её русский перевод. Изменения хранятся только в вашем BB.', experimental_multiline: true, default: '{}' },
    rutezaKeep: { type: 'string', label: 'Сохранять названия', description: 'По одному названию на строке. Эти подписи останутся в исходном виде.', experimental_multiline: true, default: '' },
  });
}
