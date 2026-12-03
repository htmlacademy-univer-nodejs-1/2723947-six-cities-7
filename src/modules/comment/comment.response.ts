import {Request} from 'express';
import {toUserResponse, UserResponse} from '../user/user.response.js';
import {CommentView} from './comment-service.interface.js';

export interface CommentResponse {
  id: string;
  text: string;
  rating: number;
  publicationDate: Date;
  author: UserResponse;
}

export function toCommentResponse(comment: CommentView, request: Request): CommentResponse {
  return {
    id: comment._id.toString(),
    text: comment.text,
    rating: comment.rating,
    publicationDate: comment.publicationDate,
    author: toUserResponse(comment.author, request),
  };
}
