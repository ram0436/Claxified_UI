import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, Subject } from "rxjs";
import { environment } from "src/environments/environment";

@Injectable({
  providedIn: "root",
})
export class CommonService {
  private dataSubject = new Subject<any>();
  private postDetailsSubject = new BehaviorSubject<any>(null);

  constructor(private httpClient: HttpClient) {}
  private BaseURL = environment.baseUrl;

  getAllItems() {
    return this.httpClient.get(
      `${this.BaseURL}Dashboard/GetAll?pageIndex=1&pageSize=30`
    );
  }
  getDashboardItemByGuid(categoryId: number, tabRefGuid: string) {
    return this.httpClient.get(
      `${this.BaseURL}Dashboard/GetDashboardItemByGuid?categoryId=${categoryId}&tabRefGuid=${tabRefGuid}`
    );
  }
  getAddress(pinCode: any) {
    return this.httpClient.get(
      "https://api.postalpincode.in/pincode/" + pinCode
    );
  }
  getCountry() {
    return this.httpClient.get(`${this.BaseURL}Common/GetCountry`);
  }
  getStatesByCountry(countryId: Number) {
    return this.httpClient.get(
      `${this.BaseURL}Common/GetAllState?countryId=` + countryId
    );
  }
  getCitiesByState(stateId: Number) {
    return this.httpClient.get(
      `${this.BaseURL}Common/GetAllCity?stateId=` + stateId
    );
  }
  getNearPlacesByCity(cityId: Number) {
    return this.httpClient.get(
      `${this.BaseURL}Common/GetAllNearBy?cityId=` + cityId
    );
  }
  /**
   * GET Common/nearby: nearby locations whose name contains `search`.
   * `cityId` is optional in the API contract: omitted, the API matches across
   * all cities; `cityId=0` is rejected (400), so only a real id is sent.
   */
  searchNearbyLocations(search: string, cityId?: number | null) {
    let params = new HttpParams().set("search", search);
    const id = Number(cityId);
    if (Number.isFinite(id) && id > 0) {
      params = params.set("cityId", String(id));
    }
    return this.httpClient.get(`${this.BaseURL}Common/nearby`, { params });
  }
  getAllCategory() {
    return this.httpClient.get(`${this.BaseURL}Common/GetAllCategory`);
  }
  getSubCategoryByCategoryId(categoryId: Number) {
    return this.httpClient.get(
      `${this.BaseURL}Common/GetSubCategory?categoryId=` + categoryId
    );
  }
  setData(data: any) {
    this.dataSubject.next(data);
  }

  getData() {
    return this.dataSubject.asObservable();
  }
  setPostDetails(data: any) {
    this.postDetailsSubject.next(data);
  }
  getPostDetails() {
    return this.postDetailsSubject.asObservable();
  }
  getAllAdsByUserId(userId: number) {
    return this.httpClient.get(
      `${this.BaseURL}User/GetAllAdsByUserId?userId=` + userId
    );
  }

  getGenPrompt(payload: any) {
    return this.httpClient.post(`${this.BaseURL}Gen/Prompt`, payload);
  }
}
