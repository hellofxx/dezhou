/**
 * XMOD-012：hand-history 牌局复盘数据的备份读写封装，供设置页导出/导入使用。
 * IndexedDB 连接、游标读取与事务收尾统一由 shared/stores/handHistoryDatabase 持有；
 * 本模块只保留备份 API 与不依赖 hand-history 模块类型的载荷形状。
 *
 * 幂等性：`hands` objectStore 以 `id` 为主键，写入采用 put 语义——重复写入
 * 同 id 覆盖旧值而非新增，因此重复导入同一备份文件天然去重，不产生重复牌局。
 * 备份完整性：导出读取全部牌局，由调用方负责最终序列化；读取失败时必须标注为
 * 「部分导出」，不得用空数组冒充完整备份。
 */
import {
  replaceHandHistoryRecords,
  putHandHistoryRecords,
  readAllHandHistoryRecords,
} from '@/shared/stores/handHistoryDatabase';

/** 单条牌局数据的备份形态（不依赖 hand-history 模块类型，防模块间直接引用）。 */
export type BackupHand = Record<string, unknown>;

/** 读取全部牌局复盘数据（用于导出序列化）。 */
export async function loadAllHands(): Promise<BackupHand[]> {
  return readAllHandHistoryRecords<BackupHand>();
}

/** 恢复牌局复盘数据。以 id 为主键 put，天然幂等去重（重复导入覆盖旧值）。 */
export async function saveAllHands(hands: BackupHand[]): Promise<void> {
  if (hands.length === 0) return;
  await putHandHistoryRecords(hands);
}

/** 完整恢复用：以备份内容替换全部牌局（空数组会清空），旧牌局不再保留。 */
export async function replaceAllHands(hands: BackupHand[]): Promise<void> {
  await replaceHandHistoryRecords(hands);
}
