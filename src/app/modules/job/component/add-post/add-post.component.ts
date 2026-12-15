import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Inject,
  ViewChild,
} from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from 'src/app/modules/user/service/user.service';
import { Common } from 'src/app/shared/model/CommonPayload';
import {
  LocationSelection,
  applyLocationToClassifiedPayload,
  emptyLocationSelection,
  locationFromClassified,
  toApiLocationId,
} from 'src/app/shared/location/location.model';
import { CommonService } from 'src/app/shared/service/common.service';
import { JobService } from '../../service/job.service';
import { SalaryPeriod } from 'src/app/shared/enum/SalaryPeriod';
import { PositionType } from 'src/app/shared/enum/PositionType';
import { AdminDashboardService } from './../../../admin/service/admin-dashboard.service';
import { MatRadioGroup, MatRadioButton } from '@angular/material/radio';
import {
  MatAutocomplete,
  MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import { MatSelectionList } from '@angular/material/list';
import { Filter } from 'src/app/shared/model/Filter';
import { Observable, map, startWith } from 'rxjs';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'app-add-post',
  templateUrl: './add-post.component.html',
  styleUrls: [
    './add-post.component.css',
    '../../../moduleaddpost.component.css',
  ],
})
export class AddPostComponent implements AfterViewInit {
  @ViewChild('descriptionEditor')
  descriptionEditorRef?: ElementRef<HTMLDivElement>;
  cardsCount: any[] = new Array(10);
  currentImageIndex: any = 0;
  numericValue: number = 0;
  selectedImage: string = '';
  commonPayload: Common = new Common();
  subCategory: string = '';
  mainCategory: string = '';
  currentUploadImageIndex: number = 0;
  allUploadedFiles: any = [];
  progress: boolean = false;
  imageUrl: string = '../../../../../assets/img_not_available.png';
  salaryPeriods = Object.keys(SalaryPeriod).map((key: any) => ({
    label: key,
    id: SalaryPeriod[key],
    selected: false,
  }));
  positionTypes = Object.keys(PositionType).map((key: any) => ({
    label: key,
    id: PositionType[key],
    selected: false,
  }));
  firstImageUploaded: boolean = false; // Changes made by Hamza
  isFromAdmin: boolean = false;
  jobData: any = {
    salaryPeriodType: null,
    positionType: null,
    salaryFrom: null,
    salaryTo: null,
  };

  postOffices: any[] = [];

  isPriceValid: boolean = true;

  // PIN code confirmation is hidden in the template; 'manual' is the
  // State -> City -> Near By selector.
  locationConfirmationType: 'pincode' | 'manual' = 'manual';
  locationSelection: LocationSelection = emptyLocationSelection();

  @ViewChild(MatSelectionList)
  matSelectionList!: MatSelectionList;

  userData: any = {
    id: null,
    authToken: null,
    userId: null,
    firstName: null,
    lastName: null,
    role: null,
    mobileNumber: null,
    isActiveUser: false,
    watsAppNumber: null,
    email: null,
    isBlockedUser: false,
  };

  isAppSupport: boolean = false;

  loadingAIDetails: boolean = false;

  canUseAIDetails: boolean = false;

  mode: any;
  constructor(
    private jobService: JobService,
    private commonService: CommonService,
    private snackBar: MatSnackBar,
    private route: ActivatedRoute,
    private AdminDashboardService: AdminDashboardService,
    @Inject(DOCUMENT) private document: Document,
    private userService: UserService,
    private router: Router,
  ) {}

  ngOnInit() {
    var role = localStorage.getItem('role');
    if (role != null && role == 'AppSupport') this.isAppSupport = true;
    else this.isAppSupport = false;
    this.canUseAIDetails = role === 'Admin' || role === 'AppSupport';
    this.route.queryParams.subscribe((params) => {
      this.isFromAdmin = params['fromAdmin'] === 'true';
    });
    this.salaryPeriods = this.salaryPeriods.slice(
      this.salaryPeriods.length / 2,
    );
    this.positionTypes = this.positionTypes.slice(
      this.positionTypes.length / 2,
    );
    this.getUserData();
    for (var i = 0; i < this.cardsCount.length; i++) {
      this.cardsCount[i] = '';
    }
    this.route.queryParams.subscribe((params) => {
      this.subCategory = params['sub'].replaceAll('%20', ' ');
      this.mainCategory = params['main'].replaceAll('%20', ' ');
      this.setCategoryId();
      this.mode = params['mode'];
      if (this.mode != undefined) {
        let guid = localStorage.getItem('guid');
        this.jobService.getJobPostByGuid(guid).subscribe((res: any) => {
          this.commonPayload = res[0];
          this.locationSelection = locationFromClassified(res[0]);
          Object.keys(this.jobData).forEach((key) => {
            this.jobData[key] = res[0][key];
          });
          res[0].jobImageList.forEach((image: any, index: any) => {
            this.cardsCount[index] = image.imageURL;
          });
        });
      }
    });
  }

  ngAfterViewInit(): void {
    this.hydrateDescriptionEditor();
  }

  private hydrateDescriptionEditor(): void {
    setTimeout(() => {
      if (this.descriptionEditorRef) {
        this.descriptionEditorRef.nativeElement.innerHTML = String(
          this.commonPayload.discription || '',
        );
      }
    });
  }

  exec(command: string, value: string = ''): void {
    document.execCommand(command, false, value);
    this.descriptionEditorRef?.nativeElement.focus();
    if (this.descriptionEditorRef) {
      this.onDescriptionInput(this.descriptionEditorRef.nativeElement);
    }
  }

  insertLink(): void {
    const url = window.prompt('Enter a URL');
    if (url) {
      this.exec('createLink', url);
    }
  }

  onDescriptionInput(el: HTMLDivElement): void {
    this.commonPayload.discription = el.innerHTML;
  }

  private stripHtml(html: string): string {
    const tmp = this.document.createElement('div');
    tmp.innerHTML = html || '';
    return tmp.textContent || tmp.innerText || '';
  }

  getAIDetails() {
    const city = this.commonPayload.city;

    const nearBy = this.commonPayload.nearBy;

    const selectedPositionType = this.positionTypes.find(
      (p) => p.id === this.jobData.positionType,
    );

    if (!this.jobData.salaryFrom || !city || !nearBy || !selectedPositionType) {
      this.showNotification(
        'Please fill Position Type, Salary and Location before generating AI details',
      );
      return;
    }

    const payload: any = {
      category: `${this.mainCategory}/${this.subCategory}`,
      positionType: selectedPositionType.label,
      salary: Number(this.jobData.salaryFrom),
      city: city,
      nearBy: nearBy,
    };

    this.loadingAIDetails = true;
    this.commonService.getGenPrompt(payload).subscribe({
      next: (res: any) => {
        this.loadingAIDetails = false;
        this.commonPayload.title = res.title;
        this.commonPayload.discription = res.description;
        this.showNotification(
          'AI details generated. Review and edit if needed.',
        );
      },
      error: () => {
        this.loadingAIDetails = false;
        this.showNotification(
          'Failed to generate AI details, please try again',
        );
      },
    });
  }
  updateLocationFromAddress(data: any) {
    if (data[0].PostOffice != null) {
      var address = data[0].PostOffice[0];
      this.commonPayload.state = address.State;
      this.commonPayload.city = address.District;
      this.postOffices = data[0].PostOffice;
      // If there are multiple post offices, set the default value to the first one
      if (this.postOffices.length > 1) {
        this.commonPayload.nearBy = this.postOffices[0].Name;
      } else {
        this.commonPayload.nearBy = address.Name;
      }
    }
  }

  /** Receives every change from <app-location-selector>. */
  onLocationSelected(selection: LocationSelection): void {
    this.locationSelection = selection;
    applyLocationToClassifiedPayload(this.commonPayload, selection);
  }

  resetManualLocationInputs() {
    this.onLocationSelected(emptyLocationSelection());
  }

  onLocationConfirmationTypeChange() {
    if (this.locationConfirmationType === 'pincode') {
      this.resetManualLocationInputs();
    }
  }

  allowOnlyNumbers(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const inputValue = inputElement.value;
    const numericInput = inputValue.replace(/[^0-9.-]/g, '');
    inputElement.value = numericInput;
    this.numericValue = parseFloat(numericInput);
  }
  allowOnlyNumbersPincode(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const inputValue = inputElement.value;
    const numericInput = inputValue.replace(/[^0-9.-]/g, '');
    inputElement.value = numericInput;
    this.numericValue = parseFloat(numericInput);
  }
  selectFile() {
    if (this.document) {
      const uploadElement = this.document.getElementById('fileUpload');
      if (uploadElement) {
        uploadElement.click();
      }
    }
  }
  selectImage(event: any): void {
    var files = event.target.files;
    const formData = new FormData();
    this.progress = true;
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
    this.jobService.uploadJobImages(formData).subscribe((data: any) => {
      this.progress = false;
      let imagesLength = data.length;
      let dataIndex = 0;

      for (
        let j = 0;
        j < this.cardsCount.length && dataIndex < data.length;
        j++
      ) {
        if (this.cardsCount[j] === '') {
          this.cardsCount[j] = data[dataIndex];
          dataIndex++;
          imagesLength--;
        }

        // Set firstImageUploaded to true if this is the first image
        if (!this.firstImageUploaded) {
          this.firstImageUploaded = true;
        }
      }
    });
  }
  deleteBackgroundImage(index: any): void {
    for (let i = index; i < this.cardsCount.length - 1; i++) {
      this.cardsCount[i] = this.cardsCount[i + 1];
    }
    this.cardsCount[this.cardsCount.length - 1] = '';
  }
  postAdd() {
    this.commonPayload.isPremium = true;
    this.commonPayload.isActive = true;
    this.commonPayload.createdBy = this.userData.id;
    this.commonPayload.createdOn = new Date().toISOString().slice(0, 23);
    this.commonPayload.modifiedBy = this.userData.id;
    this.commonPayload.modifiedOn = new Date().toISOString().slice(0, 23);
    this.commonPayload.price = Number(this.commonPayload.price);
    this.commonPayload.name = this.userData.firstName;
    this.commonPayload.mobile = this.userData.mobileNo;
    var payload = this.addSpecificPayload(this.commonPayload);
    if (payload.id) this.updateJobPost(payload);
    else this.saveJobPost(payload);
  }

  verifyAdd() {
    // this.commonPayload.isPremium = true;
    // this.commonPayload.isActive = true;
    // this.commonPayload.createdBy = this.userData.id;
    // this.commonPayload.createdOn = new Date().toISOString().slice(0, 23);
    // this.commonPayload.modifiedBy = this.userData.id;
    // this.commonPayload.modifiedOn = new Date().toISOString().slice(0, 23);
    // this.commonPayload.price = Number(this.commonPayload.price);
    // this.commonPayload.name = this.userData.firstName;
    // this.commonPayload.mobile = this.userData.mobileNo;
    // var payload = this.addSpecificPayload(this.commonPayload);
    if (this.isFromAdmin) {
      this.route.queryParams.subscribe((params) => {
        const categoryId = params['categoryId'];
        const tableRefGuid = params['tableRefGuid'];

        this.AdminDashboardService.verifyAd(categoryId, tableRefGuid).subscribe(
          (response: any) => {
            // console.log('API Response:', response);
            this.adVerifiedNotification('Ad verified successfully');
          },
          (error: any) => {
            // console.error('API Error:', error);
          },
        );
      });
    }
  }

  adVerifiedNotification(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
    this.router.navigateByUrl('/my-claxified/admin-overview');
  }

  getAddress(event: any) {
    let pincode = event.target.value;
    if (pincode.length === 6) {
      this.commonService.getAddress(pincode).subscribe((data: any) => {
        if (data[0].PostOffice != null) {
          var address = data[0].PostOffice[0];
          this.commonPayload.state = address.State;
          this.commonPayload.city = address.District;
          this.postOffices = data[0].PostOffice;
          if (this.postOffices.length > 1) {
            this.commonPayload.nearBy = this.postOffices[0].Name;
          } else {
            this.commonPayload.nearBy = address.Name;
          }
        }
      });
    }
  }

  showNotification(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 5000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
    });
  }
  setSubCategory() {
    this.commonService
      .getSubCategoryByCategoryId(this.commonPayload.categoryId)
      .subscribe((data: any) => {
        for (let subCategory of data) {
          if (subCategory.subCategoryName == this.subCategory) {
            this.commonPayload.subCategoryId = subCategory.id;
            break;
          }
        }
      });
  }
  setCategoryId() {
    this.commonService.getAllCategory().subscribe((data: any) => {
      for (let mainCategory of data) {
        if (mainCategory.categoryName == this.mainCategory) {
          this.commonPayload.categoryId = mainCategory.id;
          this.setSubCategory();
          break;
        }
      }
    });
  }
  saveJobPost(payload: any) {
    if (this.validatePostForm(payload)) {
      if (this.locationConfirmationType === 'manual') {
        applyLocationToClassifiedPayload(payload, this.locationSelection);
      } else {
        payload.cityId = toApiLocationId(payload.cityId);
        payload.nearById = toApiLocationId(payload.nearById);
      }
      this.jobService.saveJobPost(payload).subscribe((data) => {
        this.showNotification('Post added succesfully');
        this.router.navigateByUrl('/post-menu');
      });
    }
  }
  addSpecificPayload(commonPayload: any): any {
    var imageList: { jobsId: number; imageId: string; imageURL: any }[] = [];
    this.cardsCount.forEach((imageURL) => {
      if (imageURL != '')
        imageList.push({ jobsId: 0, imageId: '100', imageURL: imageURL });
    });
    var payload = Object.assign({}, commonPayload, {
      jobImageList: imageList,
      salaryPeriodType: this.jobData.salaryPeriodType,
      positionType: this.jobData.positionType,
      salaryFrom:
        this.jobData.salaryFrom == null ? 0 : Number(this.jobData.salaryFrom),
      salaryTo:
        this.jobData.salaryTo == null ? 0 : Number(this.jobData.salaryTo),
    });
    return payload;
  }
  getUserData() {
    let userId = localStorage.getItem('id');
    if (userId != null) {
      this.userService.getUserById(Number(userId)).subscribe((res: any) => {
        this.userData = res[0];
        if (this.userData.userImageList.length > 0)
          this.imageUrl =
            this.userData.userImageList[
              this.userData.userImageList.length - 1
            ].imageURL;
      });
    }
  }
  uploadProfilePicture(event: any) {
    var files = event.target.files;
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
    this.userService.uploadProfilePicture(formData).subscribe((data: any) => {
      if (data.length > 0) {
        this.imageUrl = data[0];
        this.userService
          .getUserById(Number(localStorage.getItem('id')))
          .subscribe((userData: any) => {
            if (userData.length > 0) {
              userData[0].userImageList.push({
                id: 0,
                imageId: 'st',
                imageURL: data[0],
                usersId: Number(localStorage.getItem('id')),
              });
              this.userService.updateUser(userData[0]).subscribe((res) => {});
            }
          });
      }
    });
  }
  validatePostForm(payload: any): boolean {
    let flag = false;
    if (payload.salaryPeriodType <= 0)
      this.showNotification('salary period is required');
    else if (payload.positionType <= 0)
      this.showNotification('Position type is required');
    else if (payload.title == '') this.showNotification('Title is required');
    else if (payload.title.length < 15 || payload.title.length > 120)
      this.showNotification('Title should be min 15 and max of 120 charecters');
    else if (payload.discription == '')
      this.showNotification('Description is required');
    else if (
      payload.discription.length < 15 ||
      payload.discription.length > 10000
    )
      this.showNotification(
        'Description should be min 15 and max 10000 charecters',
      );
    else if (payload.jobImageList.length <= 0)
      this.showNotification('In upload photo, at least 1 photo is required.');
    else if (
      this.locationConfirmationType === 'pincode' &&
      payload.pincode.length < 6
    )
      this.showNotification('Pincode should be 6 digits');
    else if (
      this.locationConfirmationType === 'manual' &&
      (!payload.state || !payload.city)
    ) {
      this.showNotification(
        'Please select your State and City',
      );
    } else flag = true;
    return flag;
  }
  selectProfilePicture() {
    if (this.document) {
      const uploadElement = this.document.getElementById('upload');
      if (uploadElement) {
        uploadElement.click();
      }
    }
  }
  selectSalaryPeriod(salaryPeriod: any) {
    salaryPeriod.selected = !salaryPeriod.selected;
    if (salaryPeriod.selected) this.jobData.salaryPeriodType = salaryPeriod.id;
    else this.jobData.salaryPeriodType = 0;
  }
  selectPositionType(positionType: any) {
    positionType.selected = !positionType.selected;
    if (positionType.selected) this.jobData.positionType = positionType.id;
    else this.jobData.positionType = 0;
  }
  updateJobPost(payload: any) {
    if (this.validatePostForm(payload)) {
      if (this.locationConfirmationType === 'manual') {
        applyLocationToClassifiedPayload(payload, this.locationSelection);
      } else {
        payload.cityId = toApiLocationId(payload.cityId);
        payload.nearById = toApiLocationId(payload.nearById);
      }
      this.jobService.updateJobPost(payload).subscribe((data) => {
        this.showNotification('Post updated succesfully');
        this.router.navigateByUrl('/post-menu');
      });
    }
  }
}
