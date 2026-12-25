import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PageComponent } from './page/page.component';
import { NotFoundComponent } from './not-found/not-found.component';



@NgModule({
  declarations: [
    PageComponent
  ],
  imports: [
    CommonModule,
    NotFoundComponent
  ]
})
export class PagesModule { }
