import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  standalone: false,  
  selector: 'app-signup-success-dialog',
  templateUrl: './signup-success-dialog.component.html',
  styleUrls: ['./signup-success-dialog.component.css']
})
export class SignupSuccessDialogComponent {
  constructor(@Inject(MAT_DIALOG_DATA) public data: { fullName: string }) {}
}
