import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { UserService } from '../../user/service/user.service';
import {
  LeadCustomer,
  currentLeadUserId,
  hasLeadSession,
  leadCustomerFromProfile,
} from '../model/business-enquiry';

/**
 * The logged-in customer for the Enquiry / Request a Quote forms.
 *
 * The login stores only the token, role, id and first name, so the name and
 * mobile number come from the user's profile (GET User/{id}, the same call
 * My Claxified Settings uses). Nothing is cached: each form reads the
 * current profile, so a just-completed profile is used straight away.
 */
@Injectable({ providedIn: 'root' })
export class LeadCustomerService {
  constructor(private userService: UserService) {}

  /** True when a login session exists (token and user id). */
  isLoggedIn(): boolean {
    return hasLeadSession(this.storage());
  }

  /** The logged-in user id, or null without a session. */
  currentUserId(): number | null {
    return this.isLoggedIn() ? currentLeadUserId(this.storage()) : null;
  }

  /** Loads the logged-in customer; errors when there is no session. */
  loadCustomer(): Observable<LeadCustomer> {
    const userId = this.currentUserId();
    if (!userId) {
      return throwError(() => new Error('Not logged in'));
    }
    const sessionName = this.storage()?.getItem('firstName') ?? null;
    return this.userService
      .getUserById(userId)
      .pipe(map((res) => leadCustomerFromProfile(res, userId, sessionName)));
  }

  private storage(): Storage | null {
    try {
      return localStorage;
    } catch {
      return null;
    }
  }
}
