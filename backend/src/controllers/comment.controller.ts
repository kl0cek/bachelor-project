import { Response, NextFunction } from 'express';
import { commentService } from '../services/comment.service';
import { successResponse } from '../utils/response';
import { AuthRequest } from '../middleware/auth.middleware';
import { ForbiddenError, NotFoundError } from '../utils/errors';

class CommentController {
  async getByActivity(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { activityId } = req.params;
      const comments = await commentService.getByActivity(activityId);
      res.json(successResponse(comments));
    } catch (error) {
      next(error);
    }
  }

  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { activityId } = req.params;
      const { comment } = req.body;
      const userId = req.userId!;

      const newComment = await commentService.create({
        activity_id: activityId,
        user_id: userId,
        comment,
      });

      res.status(201).json(successResponse(newComment, 'Comment added successfully'));
    } catch (error) {
      next(error);
    }
  }

  async update(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { comment } = req.body;
      const userId = req.userId!;

      const existingComment = await commentService.getById(id);
      if (!existingComment) {
        throw new NotFoundError('Comment not found');
      }

      if (existingComment.user_id !== userId) {
        throw new ForbiddenError('You can only edit your own comments');
      }

      const updated = await commentService.update(id, { comment });
      res.json(successResponse(updated, 'Comment updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const existingComment = await commentService.getById(id);
      if (!existingComment) {
        throw new NotFoundError('Comment not found');
      }

      if (existingComment.user_id !== userId) {
        throw new ForbiddenError('You can only delete your own comments');
      }

      await commentService.delete(id);
      res.json(successResponse(null, 'Comment deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const commentController = new CommentController();
