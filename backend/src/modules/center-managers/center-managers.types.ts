export interface ICenterManagerProfile {
  id: string;
  userId: string;
  centerName: string;
  branchCode: string;
  contactNumber: string;
  address?: string;
}

export interface CreateCenterManagerDto {
  userId: string;
  centerName: string;
  branchCode: string;
  contactNumber: string;
  address?: string;
}

