import { Injectable } from '@nestjs/common';

@Injectable()
export class AdminService {
  listSellerRequests() {
    return `This action lists all seller requests`;
  }

  reviewSellerRequest(id: number, dto: any) {
    return `This action reviews seller request ${id} with status: ${dto.status}`;
  }

  listuser() {
    return `This action lists all user`;
  }

  updateUserRoles(id: number, dto: any) {
    return `This action updates roles for user ${id} to: ${dto.roles.join(', ')}`;
  }

  getAuditLogs() {
    return `This action returns audit logs`;
  }

}

