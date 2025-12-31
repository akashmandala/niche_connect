import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // User profile procedures
  user: router({
    getProfile: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        return await db.getUserById(input.userId);
      }),

    updateProfile: protectedProcedure
      .input(z.object({
        name: z.string().optional(),
        bio: z.string().optional(),
        avatarUrl: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Update user profile in database
        const userDb = await db.getDb();
        if (userDb) {
          const { users } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          await userDb.update(users).set(input).where(eq(users.id, ctx.user.id));
        }
        return { success: true };
      }),
  }),

  // Post procedures
  post: router({
    create: protectedProcedure
      .input(z.object({
        title: z.string().min(1).max(255),
        content: z.string().min(1),
        imageUrl: z.string().optional(),
        communityId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.createPost({
          userId: ctx.user.id,
          title: input.title,
          content: input.content,
          imageUrl: input.imageUrl,
          communityId: input.communityId,
        });
        return result;
      }),

    getById: publicProcedure
      .input(z.object({ postId: z.number() }))
      .query(async ({ input }) => {
        return await db.getPostById(input.postId);
      }),

    getFeed: publicProcedure
      .input(z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        return await db.getPostsFeed(input.limit, input.offset);
      }),

    getByCommunity: publicProcedure
      .input(z.object({
        communityId: z.number(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        return await db.getPostsByCommunity(input.communityId, input.limit, input.offset);
      }),

    getByUser: publicProcedure
      .input(z.object({
        userId: z.number(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        return await db.getPostsByUser(input.userId, input.limit, input.offset);
      }),

    update: protectedProcedure
      .input(z.object({
        postId: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        imageUrl: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const post = await db.getPostById(input.postId);
        if (!post || post.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        await db.updatePost(input.postId, {
          title: input.title,
          content: input.content,
          imageUrl: input.imageUrl,
        });
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ postId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const post = await db.getPostById(input.postId);
        if (!post || post.userId !== ctx.user.id) {
          throw new Error("Unauthorized");
        }
        await db.deletePost(input.postId);
        return { success: true };
      }),

    search: publicProcedure
      .input(z.object({
        query: z.string().min(1),
        limit: z.number().default(20),
      }))
      .query(async ({ input }) => {
        return await db.searchPosts(input.query, input.limit);
      }),
  }),

  // Comment procedures
  comment: router({
    create: protectedProcedure
      .input(z.object({
        postId: z.number(),
        content: z.string().min(1),
        parentCommentId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.createComment({
          postId: input.postId,
          userId: ctx.user.id,
          content: input.content,
          parentCommentId: input.parentCommentId,
        });
        return result;
      }),

    getByPost: publicProcedure
      .input(z.object({
        postId: z.number(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        return await db.getCommentsByPost(input.postId, input.limit, input.offset);
      }),

    getReplies: publicProcedure
      .input(z.object({ parentCommentId: z.number() }))
      .query(async ({ input }) => {
        return await db.getReplies(input.parentCommentId);
      }),

    update: protectedProcedure
      .input(z.object({
        commentId: z.number(),
        content: z.string().min(1),
      }))
      .mutation(async ({ ctx, input }) => {
        const commentDb = await db.getDb();
        if (commentDb) {
          const { comments } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const result = await commentDb.select().from(comments).where(eq(comments.id, input.commentId)).limit(1);
          if (!result || result[0]?.userId !== ctx.user.id) {
            throw new Error("Unauthorized");
          }
        }
        await db.updateComment(input.commentId, { content: input.content });
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ commentId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const commentDb = await db.getDb();
        if (commentDb) {
          const { comments } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const result = await commentDb.select().from(comments).where(eq(comments.id, input.commentId)).limit(1);
          if (!result || result[0]?.userId !== ctx.user.id) {
            throw new Error("Unauthorized");
          }
        }
        await db.deleteComment(input.commentId);
        return { success: true };
      }),
  }),

  // Reaction procedures
  reaction: router({
    add: protectedProcedure
      .input(z.object({
        postId: z.number().optional(),
        commentId: z.number().optional(),
        reactionType: z.string().default("like"),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.addReaction({
          userId: ctx.user.id,
          postId: input.postId,
          commentId: input.commentId,
          reactionType: input.reactionType,
        });
        return result;
      }),

    remove: protectedProcedure
      .input(z.object({
        postId: z.number().optional(),
        commentId: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const removed = await db.removeReaction(ctx.user.id, input.postId, input.commentId);
        return { success: removed };
      }),

    hasReacted: publicProcedure
      .input(z.object({
        userId: z.number(),
        postId: z.number().optional(),
        commentId: z.number().optional(),
      }))
      .query(async ({ input }) => {
        return await db.hasUserReacted(input.userId, input.postId, input.commentId);
      }),
  }),

  // Community procedures
  community: router({
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        slug: z.string().min(1).max(255),
        description: z.string().optional(),
        coverImageUrl: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const result = await db.createCommunity({
          name: input.name,
          slug: input.slug,
          description: input.description,
          coverImageUrl: input.coverImageUrl,
        });
        return result;
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return await db.getCommunityBySlug(input.slug);
      }),

    getById: publicProcedure
      .input(z.object({ communityId: z.number() }))
      .query(async ({ input }) => {
        return await db.getCommunityById(input.communityId);
      }),

    search: publicProcedure
      .input(z.object({
        query: z.string().min(1),
        limit: z.number().default(20),
      }))
      .query(async ({ input }) => {
        return await db.searchCommunities(input.query, input.limit);
      }),

    getAll: publicProcedure
      .input(z.object({
        limit: z.number().default(20),
        offset: z.number().default(0),
      }))
      .query(async ({ input }) => {
        return await db.getAllCommunities(input.limit, input.offset);
      }),

    join: protectedProcedure
      .input(z.object({ communityId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.joinCommunity(ctx.user.id, input.communityId);
        return { success: true };
      }),

    leave: protectedProcedure
      .input(z.object({ communityId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.leaveCommunity(ctx.user.id, input.communityId);
        return { success: true };
      }),

    getUserCommunities: protectedProcedure
      .query(async ({ ctx }) => {
        return await db.getUserCommunities(ctx.user.id);
      })
  }),
});

export type AppRouter = typeof appRouter;
