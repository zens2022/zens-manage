import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AssetItem, AssetRecord } from '../../../../models/asset.model';

export interface AssetDialogData {
  editRecord?: AssetRecord;
  lastItems?: AssetItem[];
  lastRecordDate?: string;
}

export interface DialogAssetItem extends AssetItem {
  prevValue?: number;
}

export interface DialogNoteItem {
  id: string;
  text: string;
}

@Component({
  selector: 'app-asset-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule
  ],
  templateUrl: './asset-dialog.component.html',
  styleUrl: './asset-dialog.component.scss'
})
export class AssetDialogComponent implements OnInit {
  isEdit = false;
  date: string = new Date().toISOString().slice(0, 10);
  items: DialogAssetItem[] = [];
  notes: DialogNoteItem[] = [];
  newNoteText = '';
  errorMessage = '';

  get showPreviousColumn(): boolean {
    return !!this.data?.lastRecordDate;
  }

  constructor(
    public dialogRef: MatDialogRef<AssetDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: AssetDialogData
  ) {}

  ngOnInit(): void {
    if (this.data?.editRecord) {
      this.isEdit = true;
      this.date = this.data.editRecord.date;

      const prevMap = new Map<string, number>();
      if (this.data.lastItems) {
        for (const prevItem of this.data.lastItems) {
          prevMap.set(prevItem.name.trim().toLowerCase(), prevItem.value);
        }
      }

      this.items = this.data.editRecord.items.map(i => ({
        ...i,
        category: i.category || 'none',
        prevValue: prevMap.get(i.name.trim().toLowerCase())
      }));

      this.notes = (this.data.editRecord.notes || []).map(text => ({
        id: this.generateId('note'),
        text
      }));
    } else {
      this.isEdit = false;
      this.date = new Date().toISOString().slice(0, 10);
      this.notes = [];
      if (this.data?.lastItems && this.data.lastItems.length > 0) {
        this.loadLastItems();
      } else {
        this.items = [{ id: 'item_1', name: '', value: 0, category: 'none' }];
      }
    }
  }

  private generateId(prefix: string): string {
    return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
  }

  loadLastItems(): void {
    if (this.data?.lastItems) {
      this.items = this.data.lastItems.map(it => ({
        id: this.generateId('item'),
        name: it.name,
        value: 0,
        category: it.category || 'none',
        prevValue: it.value
      }));
    }
  }

  applyPrevValue(item: DialogAssetItem): void {
    if (item.prevValue !== undefined) {
      item.value = item.prevValue;
    }
  }

  addItem(): void {
    this.items.push({
      id: this.generateId('item'),
      name: '',
      value: 0,
      category: 'none'
    });
  }

  onEnterValue(index: number): void {
    if (index === this.items.length - 1) {
      this.addItem();
    }
  }

  removeItem(index: number): void {
    if (this.items.length > 1) {
      this.items.splice(index, 1);
    }
  }

  addNote(): void {
    const trimmed = this.newNoteText.trim();
    if (!trimmed) return;
    this.notes.push({
      id: this.generateId('note'),
      text: trimmed
    });
    this.newNoteText = '';
  }

  removeNote(index: number): void {
    this.notes.splice(index, 1);
  }

  getActiveNotesCount(): number {
    const existingCount = this.notes.filter(n => n.text.trim().length > 0).length;
    return existingCount + (this.newNoteText.trim().length > 0 ? 1 : 0);
  }

  calculateTotal(): number {
    return this.items.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  }

  onSave(): void {
    this.errorMessage = '';
    if (!this.date) {
      this.errorMessage = 'Please specify a record date';
      return;
    }

    const invalidItem = this.items.find(i => !i.name || i.name.trim() === '');
    if (invalidItem) {
      this.errorMessage = 'All items must have a name';
      return;
    }

    const finalNotes = this.notes
      .map(n => n.text.trim())
      .filter(text => text.length > 0);
    const pendingNote = this.newNoteText.trim();
    if (pendingNote) {
      finalNotes.push(pendingNote);
    }

    this.dialogRef.close({
      date: this.date,
      items: this.items.map(({ prevValue, ...rest }) => rest),
      notes: finalNotes
    });
  }
}
