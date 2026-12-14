export enum MemberRole {
  Member = 'Member',
  Coordinator = 'Coordinator',
  TechLead = 'Tech Lead',
  Treasurer = 'Treasurer',
  FacultyAdvisor = 'Faculty Advisor',
}

export enum PRStatus {
  Open = 'Open',
  ChangesRequested = 'Changes Requested',
  Approved = 'Approved',
  Merged = 'Merged',
}

export interface MemberData {
  rollNo: string;
  fullName: string;
  email: string;
  department: string;
  year: number;
  clubId: string;
  role: MemberRole;
  joinedAt: string;
}

export interface EventData {
  id: string;
  clubId: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  capacity: number;
  registeredCount: number;
  category: string;
  imageUrl?: string;
}

export interface ClubData {
  id: string;
  name: string;
  category: string;
  branchName: string;
  leadName: string;
  meetingSchedule: string;
  room: string;
  description: string;
  imageUrl?: string;
  accentColor: string;
}

export interface ActivityRecord {
  id: string;
  clubId: string;
  clubName: string;
  summary: string;
  actor: string;
  timestamp: string;
  type: 'registration' | 'event' | 'pr_merge' | 'reminder';
}

export interface PullRequestRecord {
  id: string;
  prNumber: number;
  clubId: string;
  sourceBranch: string;
  targetBranch: string;
  title: string;
  author: string;
  authorRollNo: string;
  status: PRStatus;
  createdAt: string;
  proposedEvent: Omit<EventData, 'id' | 'registeredCount'>;
  reviewNotes: string[];
}

export interface ReminderRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  clubName: string;
  scheduledDate: string;
  channel: string;
  message: string;
  generatedAt: string;
}

export class Member {
  public readonly rollNo: string;
  public fullName: string;
  public email: string;
  public department: string;
  public year: number;
  public clubId: string;
  public role: MemberRole;
  public readonly joinedAt: string;

  constructor(data: MemberData) {
    this.rollNo = data.rollNo.trim().toUpperCase();
    this.fullName = data.fullName.trim();
    this.email = data.email.trim().toLowerCase();
    this.department = data.department.trim();
    this.year = data.year;
    this.clubId = data.clubId;
    this.role = data.role;
    this.joinedAt = data.joinedAt;
  }

  public isLeadershipRole(): boolean {
    return (
      this.role === MemberRole.Coordinator ||
      this.role === MemberRole.TechLead ||
      this.role === MemberRole.Treasurer ||
      this.role === MemberRole.FacultyAdvisor
    );
  }

  public getDisplaySignature(): string {
    return `${this.fullName} (${this.rollNo}) · ${this.role}`;
  }

  public toJSON(): MemberData {
    return {
      rollNo: this.rollNo,
      fullName: this.fullName,
      email: this.email,
      department: this.department,
      year: this.year,
      clubId: this.clubId,
      role: this.role,
      joinedAt: this.joinedAt,
    };
  }
}

export class Event {
  public readonly id: string;
  public clubId: string;
  public title: string;
  public description: string;
  public date: string;
  public time: string;
  public venue: string;
  public capacity: number;
  private _registeredCount: number;
  public category: string;
  public imageUrl?: string;

  constructor(data: EventData) {
    this.id = data.id;
    this.clubId = data.clubId;
    this.title = data.title;
    this.description = data.description;
    this.date = data.date;
    this.time = data.time;
    this.venue = data.venue;
    this.capacity = data.capacity;
    this._registeredCount = data.registeredCount;
    this.category = data.category;
    this.imageUrl = data.imageUrl;
  }

  public get registeredCount(): number {
    return this._registeredCount;
  }

  public spotsRemaining(): number {
    return Math.max(0, this.capacity - this._registeredCount);
  }

  public hasCapacity(): boolean {
    return this._registeredCount < this.capacity;
  }

  public registerAttendee(): boolean {
    if (!this.hasCapacity()) {
      return false;
    }
    this._registeredCount += 1;
    return true;
  }

  public isUpcoming(referenceDate: Date = new Date()): boolean {
    const eventDate = new Date(`${this.date}T23:59:59`);
    return eventDate.getTime() >= referenceDate.getTime();
  }

  public formatSchedule(): string {
    return `${this.date} · ${this.time} · ${this.venue}`;
  }

  public toJSON(): EventData {
    return {
      id: this.id,
      clubId: this.clubId,
      title: this.title,
      description: this.description,
      date: this.date,
      time: this.time,
      venue: this.venue,
      capacity: this.capacity,
      registeredCount: this._registeredCount,
      category: this.category,
      imageUrl: this.imageUrl,
    };
  }
}

export class Club {
  public readonly id: string;
  public name: string;
  public category: string;
  public branchName: string;
  public leadName: string;
  public meetingSchedule: string;
  public room: string;
  public description: string;
  public imageUrl?: string;
  public accentColor: string;
  private _members: Member[] = [];
  private _events: Event[] = [];

  constructor(data: ClubData, members: Member[] = [], events: Event[] = []) {
    this.id = data.id;
    this.name = data.name;
    this.category = data.category;
    this.branchName = data.branchName;
    this.leadName = data.leadName;
    this.meetingSchedule = data.meetingSchedule;
    this.room = data.room;
    this.description = data.description;
    this.imageUrl = data.imageUrl;
    this.accentColor = data.accentColor;
    this._members = members.filter((m) => m.clubId === this.id);
    this._events = events.filter((e) => e.clubId === this.id);
  }

  public get members(): Member[] {
    return [...this._members];
  }

  public get events(): Event[] {
    return [...this._events];
  }

  public addMember(member: Member): void {
    const exists = this._members.some((m) => m.rollNo === member.rollNo);
    if (exists) {
      throw new Error(`Member with roll number ${member.rollNo} is already enrolled in ${this.name}.`);
    }
    this._members.push(member);
  }

  public removeMember(rollNo: string): boolean {
    const normalized = rollNo.trim().toUpperCase();
    const initialLen = this._members.length;
    this._members = this._members.filter((m) => m.rollNo !== normalized);
    return this._members.length < initialLen;
  }

  public addEvent(event: Event): void {
    this._events.push(event);
  }

  public getUpcomingEvents(referenceDate: Date = new Date()): Event[] {
    return this._events.filter((e) => e.isUpcoming(referenceDate));
  }

  public getBranchName(): string {
    return this.branchName;
  }

  public toJSON(): ClubData {
    return {
      id: this.id,
      name: this.name,
      category: this.category,
      branchName: this.branchName,
      leadName: this.leadName,
      meetingSchedule: this.meetingSchedule,
      room: this.room,
      description: this.description,
      imageUrl: this.imageUrl,
      accentColor: this.accentColor,
    };
  }
}
