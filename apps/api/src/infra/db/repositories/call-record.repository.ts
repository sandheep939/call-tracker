import { Inject, Injectable } from '@nestjs/common';

import {
  insertNewCallRecords,
  type NewCallRecord,
} from '@call-tracker/db/call-tracking';

import { DATABASE, type AppDatabase } from '@/infra/db/database.constants';

export type NewCallRecordRow = NewCallRecord;

/** Call-record persistence. Rows always carry the caller's company id. */
@Injectable()
export class CallRecordRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  /** Returns how many of the rows were new; existing ones are skipped. */
  insertNew(rows: NewCallRecordRow[]): Promise<number> {
    return insertNewCallRecords(this.db, rows);
  }
}
