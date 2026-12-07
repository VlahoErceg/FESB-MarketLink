import { Controller, Get, Put, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { AdminService } from './admin.service';
import { ReviewSellerDto } from './dto/review-seller.dto';
import { UpdateRolesDto } from './dto/update-roles.dto';
import { SupportService } from '../support/support.service';
import { UpdateReportDto } from '../support/dto/update-report.dto';

@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly supportService: SupportService,
  ) {}

  @Get('seller-requests')
  listSellerRequests() {
    return this.adminService.listSellerRequests();
  }

  @Put('seller-requests/:id')
  reviewSellerRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewSellerDto,
  ) {
    return this.adminService.reviewSellerRequest(id, dto);
  }

  @Get('user')
  listuser() {
    return this.adminService.listuser();
  }

  @Put('user/:id/roles')
  updateUserRoles(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRolesDto,
  ) {
    return this.adminService.updateUserRoles(id, dto);
  }

  @Get('audit-logs')
  getAuditLogs() {
    return this.adminService.getAuditLogs();
  }

  @Get('reports')
  listReports() {
    return this.supportService.listReports();
  }

  @Put('reports/:id')
  updateReport(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReportDto,
  ) {
    return this.supportService.updateReport(id, dto);
  }
}

