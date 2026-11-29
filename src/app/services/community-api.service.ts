import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { getApiConfiguration } from '../auth/api-config';
import { CurrentUserContext } from '../auth/current-user-context';

export interface CommunityMemberView {
  invitationStatus?: string | null;
  personId: number; firstName: string; lastName: string; role: string;
  phoneNumber?: string; email?: string; birthDate?: string; birthdayLabel?: string; photoUrl?: string; stage?: string; accountLinked?: boolean;
}
export interface CommunityView { context: CurrentUserContext; members: CommunityMemberView[]; canAddMember: boolean; assignableRoles: string[]; canManageMarriage?: boolean; communityStage?: string | null }
export interface SpouseOptions {
  currentSpouseId: number | null; currentMarriageId: number | null;
  candidates: { personId: number; firstName: string; lastName: string }[];
}
export interface CommunityMemberDetail {
  canInvite?: boolean;
  member: CommunityMemberView; stage: string; isSelf: boolean; canEdit: boolean; canManageRole: boolean;
  canEditPhone: boolean; canEditEmail: boolean; canEditBirthDate: boolean; assignableRoles: string[];
  spouse?: { personId: number; firstName: string; lastName: string };
  accountLinked?: boolean; canManageMarriage?: boolean;
}
export interface MemberWrite {
  firstName: string; lastName: string; email?: string; phone?: string; birthDate?: string;
  clearBirthDate?: boolean; stage?: string; role?: string;
  updateSpouse?: boolean; spouseId?: number | null; expectedMarriageId?: number | null;
}
export type MemberInvitationAction = 'ACCOUNT_LINKED' | 'PENDING' | 'INVITE' | 'ADD_EMAIL' | 'FORBIDDEN';
export function memberInvitationAction(detail: CommunityMemberDetail, actor: CurrentUserContext | null): MemberInvitationAction {
  if (detail.accountLinked === true || detail.member.accountLinked === true) return 'ACCOUNT_LINKED';
  // Older detail responses omit this optional capability. Explicit denial still wins.
  const authorized = detail.canInvite ?? (!!actor?.authenticated && actor.linkedToCommunity && !!actor.communityId && detail.canEdit &&
    (actor.role === 'RESPONSIBLE' && actor.permissions.includes('EDIT_MEMBRI') || actor.role === 'CO_RESPONSIBLE' && detail.member.role === 'MEMBER' && actor.permissions.includes('EDIT_MEMBRI') && actor.permissions.includes('APPROVE_MEMBERS')));
  if (!authorized) return 'FORBIDDEN';
  if (detail.member.invitationStatus === 'PENDING') return 'PENDING';
  return detail.member.email?.trim() ? 'INVITE' : 'ADD_EMAIL';
}
export interface MemberPrivacy {
  showBirthday?: boolean;
  showPhone: boolean; showEmail: boolean; showBirthDate: boolean; showPhoto: boolean; showFamily: boolean;
  receiveBirthdayNotifications: boolean; receiveCommunityNotifications: boolean; photoUrl?: string | null;
}
export interface OwnCommunityProfile { firstName: string; lastName: string; phone: string; email: string; birthDate: string | null; photoUrl: string | null; photoUploadAvailable: boolean }

@Injectable({ providedIn: 'root' })
export class CommunityApiService {
  private readonly http = inject(HttpClient);
  private get url(): string { return `${getApiConfiguration().apiBaseUrl}/me/community`; }
  getCommunity(): Promise<CommunityView> { return firstValueFrom(this.http.get<CommunityView>(this.url).pipe(timeout(20000))); }
  getMember(id: number): Promise<CommunityMemberDetail> { return firstValueFrom(this.http.get<CommunityMemberDetail>(`${this.url}/members/${id}`).pipe(timeout(20000))); }
  getSpouseOptions(id?: number): Promise<SpouseOptions> {
    return firstValueFrom(this.http.get<SpouseOptions>(`${this.url}/spouse-options`, { params: id === undefined ? {} : { personId: id } }).pipe(timeout(20000)));
  }
  createMember(payload: MemberWrite): Promise<{ personId: number }> { return firstValueFrom(this.http.post<{ personId: number }>(`${this.url}/members`, payload).pipe(timeout(20000))); }
  updateMember(id: number, payload: MemberWrite): Promise<unknown> { return firstValueFrom(this.http.put(`${this.url}/members/${id}`, payload).pipe(timeout(20000))); }
  getPrivacy(): Promise<MemberPrivacy> { return firstValueFrom(this.http.get<MemberPrivacy>(`${this.url}/privacy`).pipe(timeout(20000))); }
  getProfile(): Promise<OwnCommunityProfile> { return firstValueFrom(this.http.get<OwnCommunityProfile>(`${this.url}/profile`).pipe(timeout(20000))); }
  saveProfile(profile: OwnCommunityProfile, removePhoto: boolean): Promise<unknown> { return firstValueFrom(this.http.put(`${this.url}/profile`, {phone:profile.phone,email:profile.email,birthDate:profile.birthDate || null,removePhoto}).pipe(timeout(20000))); }
  savePrivacy(payload: MemberPrivacy): Promise<unknown> { return firstValueFrom(this.http.put(`${this.url}/privacy`, payload).pipe(timeout(20000))); }
}
