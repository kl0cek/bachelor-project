import { AppDataSource } from '../config/database';
import { ActivityComment } from '../entities/ActivityComment.entity';
import { Activity } from '../entities/Activity.entity';
import { NotFoundError } from '../utils/errors';
import { auditService } from './audit.service';

interface CreateCommentData {
  activity_id: string;
  user_id: string;
  comment: string;
}

interface UpdateCommentData {
  comment: string;
}

class CommentService {
  private commentRepository = AppDataSource.getRepository(ActivityComment);
  private activityRepository = AppDataSource.getRepository(Activity);

  private mapComment(comment: ActivityComment) {
    return {
      id: comment.id,
      activity_id: comment.activity_id,
      user_id: comment.user_id,
      comment: comment.comment,
      created_at: comment.created_at,
      updated_at: comment.updated_at,
      username: comment.user.username,
      full_name: comment.user.full_name,
      role: comment.user.role,
    };
  }

  async getByActivity(activityId: string) {
    const activity = await this.activityRepository.findOne({
      where: { id: activityId },
    });

    if (!activity) {
      throw new NotFoundError('Activity not found');
    }

    const comments = await this.commentRepository.find({
      where: { activity_id: activityId },
      relations: ['user'],
      order: { created_at: 'ASC' },
    });

    return comments.map((c) => this.mapComment(c));
  }

  async getById(commentId: string) {
    return this.commentRepository.findOne({ where: { id: commentId } });
  }

  async create(data: CreateCommentData) {
    const activity = await this.activityRepository.findOne({
      where: { id: data.activity_id },
    });

    if (!activity) {
      throw new NotFoundError('Activity not found');
    }

    const comment = this.commentRepository.create({
      activity_id: data.activity_id,
      user_id: data.user_id,
      comment: data.comment,
    });

    const saved = await this.commentRepository.save(comment);

    const commentWithUser = await this.commentRepository.findOne({
      where: { id: saved.id },
      relations: ['user'],
    });

    if (!commentWithUser) {
      throw new NotFoundError('Comment not found after creation');
    }

    await auditService.log({
      userId: data.user_id,
      action: 'create_comment',
      resourceType: 'comment',
      resourceId: saved.id,
      changes: { activity_id: data.activity_id },
    });

    return this.mapComment(commentWithUser);
  }

  async update(commentId: string, data: UpdateCommentData) {
    const comment = await this.commentRepository.findOne({
      where: { id: commentId },
    });

    if (!comment) {
      throw new NotFoundError('Comment not found');
    }

    const originalComment = comment.comment;
    comment.comment = data.comment;
    const updated = await this.commentRepository.save(comment);

    const commentWithUser = await this.commentRepository.findOne({
      where: { id: updated.id },
      relations: ['user'],
    });

    if (!commentWithUser) {
      throw new NotFoundError('Comment not found after update');
    }

    await auditService.log({
      userId: comment.user_id,
      action: 'update_comment',
      resourceType: 'comment',
      resourceId: commentId,
      changes: { before: { comment: originalComment }, after: { comment: data.comment } },
    });

    return this.mapComment(commentWithUser);
  }

  async delete(commentId: string) {
    const comment = await this.commentRepository.findOne({ where: { id: commentId } });

    if (!comment) {
      throw new NotFoundError('Comment not found');
    }

    await this.commentRepository.delete(commentId);

    await auditService.log({
      userId: comment.user_id,
      action: 'delete_comment',
      resourceType: 'comment',
      resourceId: commentId,
    });
  }

  async getCountByActivity(activityId: string): Promise<number> {
    return this.commentRepository.count({ where: { activity_id: activityId } });
  }

  async getByUser(userId: string) {
    return this.commentRepository.find({
      where: { user_id: userId },
      relations: ['activity', 'user'],
      order: { created_at: 'DESC' },
    });
  }
}

export const commentService = new CommentService();
