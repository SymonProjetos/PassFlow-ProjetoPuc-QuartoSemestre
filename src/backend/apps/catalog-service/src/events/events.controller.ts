import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Put, Query, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthUser,
  CurrentUser,
  ParseObjectIdPipe,
  Public,
  Roles,
  UserRole,
} from '@passflow/common';
import { CreateEventDto } from './dto/create-event.dto';
import { ListEventsQuery } from './dto/list-events.query';
import { ReplaceSectorsDto, UpdateEventDto } from './dto/update-event.dto';
import { UpdateOperationsDto } from './dto/update-operations.dto';
import { EventsService, type EventImageFile } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  /** GET /api/v1/events?q=&category=&city=&from=&to= — catálogo (RF-107). */
  @Public()
  @Get()
  list(@Query() query: ListEventsQuery) {
    return this.eventsService.listPublished(query);
  }

  /** GET /api/v1/events/mine — Tela "Meus Eventos" do organizador. Antes de ':id'. */
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lista os eventos do organizador autenticado' })
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN, UserRole.GATE_OPERATOR)
  @Get('mine')
  mine(@CurrentUser() user: AuthUser) {
    // O administrador da organização enxerga os eventos do organizador dono (RF-119).
    if (user.role === UserRole.ORGANIZER) return this.eventsService.listByOrganizer(user.id);
    if ((user.role === UserRole.ORG_ADMIN || user.role === UserRole.GATE_OPERATOR) && user.organizerId) return this.eventsService.listByOrganizer(user.organizerId);
    throw new ForbiddenException('Usuário sem vínculo com organizador');
  }

  @ApiBearerAuth()
  @Roles(UserRole.ORGANIZER, UserRole.ORG_ADMIN)
  @Patch(':id/operations')
  updateOperations(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdateOperationsDto, @CurrentUser() user: AuthUser) {
    return this.eventsService.updateOperations(id, dto, user);
  }

  /** GET /api/v1/events/:id/image — imagem pública do evento. */
  @Public()
  @Get(':id/image')
  async getImage(@Param('id', ParseObjectIdPipe) id: string) {
    const image = await this.eventsService.getImage(id);
    return new StreamableFile(image.data, { type: image.contentType, disposition: 'inline' });
  }

  /** PUT /api/v1/events/:id/image — carrega ou substitui a imagem de um rascunho. */
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { image: { type: 'string', format: 'binary' } } } })
  @ApiOperation({ summary: 'Carrega a imagem do evento (JPEG, PNG ou WebP; até 2 MB)' })
  @Roles(UserRole.ORGANIZER)
  @Put(':id/image')
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 2 * 1024 * 1024 } }))
  uploadImage(
    @Param('id', ParseObjectIdPipe) id: string,
    @UploadedFile() file: EventImageFile,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.uploadImage(id, file, user);
  }

  /** GET /api/v1/events/:id — detalhes (RF-108). */
  @Public()
  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.eventsService.findById(id);
  }

  /** POST /api/v1/events — cadastro (RF-104/105/106). */
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Cria um evento em rascunho',
    description: 'Use kind=seated para enviar o mapa de assentos dentro de cada setor.',
  })
  @Roles(UserRole.ORGANIZER)
  @Post()
  create(@Body() dto: CreateEventDto, @CurrentUser() user: AuthUser) {
    if (user.role !== UserRole.ORGANIZER) {
      throw new ForbiddenException('Apenas organizadores podem criar eventos');
    }
    return this.eventsService.create(dto, user.id);
  }

  /** PATCH /api/v1/events/:id — edição dos dados do evento (RF-104/105/106). */
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Edita os dados de um evento',
    description: 'Permite atualizar informações, local, datas, estrutura e setores enquanto o evento estiver em rascunho.',
  })
  @Roles(UserRole.ORGANIZER)
  @Patch(':id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.update(id, dto, user);
  }

  /** PUT /api/v1/events/:id/sectors — capacidade (RF-105) e mapa de assentos (RF-106). */
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Substitui setores e assentos do evento',
    description: 'Disponível somente enquanto o evento estiver em rascunho; após publicar, retorna 409 Conflict.',
  })
  @Roles(UserRole.ORGANIZER)
  @Put(':id/sectors')
  replaceSectors(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ReplaceSectorsDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.replaceSectors(id, dto, user);
  }

  /** POST /api/v1/events/:id/publish — publica e cria o estoque no inventory. */
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Publica o evento',
    description: 'Muda o status para published e envia event.published ao inventory-service para criar o estoque.',
  })
  @Roles(UserRole.ORGANIZER)
  @Post(':id/publish')
  publish(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.eventsService.publish(id, user);
  }

  /** POST /api/v1/events/:id/finish — encerra um evento publicado. */
  @ApiBearerAuth()
  @Roles(UserRole.ORGANIZER)
  @Post(':id/finish')
  finish(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.eventsService.finish(id, user);
  }

  /** POST /api/v1/events/:id/cancel */
  @ApiBearerAuth()
  @Roles(UserRole.ORGANIZER)
  @Post(':id/cancel')
  cancel(@Param('id', ParseObjectIdPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.eventsService.cancel(id, user);
  }
}
