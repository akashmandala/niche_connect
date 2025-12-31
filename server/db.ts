import { eq, desc, and, or, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, posts, InsertPost, comments, InsertComment, reactions, InsertReaction, communities, InsertCommunity, communityMembers, InsertCommunityMember } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "bio", "avatarUrl"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Posts queries
export async function createPost(post: InsertPost) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(posts).values(post);
  return result;
}

export async function getPostById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getPostsFeed(limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(posts).orderBy(desc(posts.createdAt)).limit(limit).offset(offset);
}

export async function getPostsByCommunity(communityId: number, limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(posts).where(eq(posts.communityId, communityId)).orderBy(desc(posts.createdAt)).limit(limit).offset(offset);
}

export async function getPostsByUser(userId: number, limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(posts).where(eq(posts.userId, userId)).orderBy(desc(posts.createdAt)).limit(limit).offset(offset);
}

export async function updatePost(id: number, updates: Partial<InsertPost>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(posts).set(updates).where(eq(posts.id, id));
}

export async function deletePost(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(posts).where(eq(posts.id, id));
}

// Comments queries
export async function createComment(comment: InsertComment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(comments).values(comment);
  
  // Increment comment count on post
  const post = await getPostById(comment.postId);
  if (post) {
    await updatePost(comment.postId, { commentCount: post.commentCount + 1 });
  }

  return result;
}

export async function getCommentsByPost(postId: number, limit: number = 50, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(comments).where(eq(comments.postId, postId)).orderBy(desc(comments.createdAt)).limit(limit).offset(offset);
}

export async function getReplies(parentCommentId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(comments).where(eq(comments.parentCommentId, parentCommentId)).orderBy(desc(comments.createdAt));
}

export async function updateComment(id: number, updates: Partial<InsertComment>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(comments).set(updates).where(eq(comments.id, id));
}

export async function deleteComment(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(comments).where(eq(comments.id, id));
}

// Reactions queries
export async function addReaction(reaction: InsertReaction) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(reactions).values(reaction);

  // Update like count
  if (reaction.postId) {
    const post = await getPostById(reaction.postId);
    if (post) {
      await updatePost(reaction.postId, { likeCount: post.likeCount + 1 });
    }
  } else if (reaction.commentId) {
    const comment = await db.select().from(comments).where(eq(comments.id, reaction.commentId)).limit(1);
    if (comment.length > 0) {
      await updateComment(reaction.commentId, { likeCount: comment[0].likeCount + 1 });
    }
  }

  return result;
}

export async function removeReaction(userId: number, postId?: number, commentId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let condition;
  if (postId) {
    condition = and(eq(reactions.userId, userId), eq(reactions.postId, postId));
  } else if (commentId) {
    condition = and(eq(reactions.userId, userId), eq(reactions.commentId, commentId));
  } else {
    return false;
  }
  
  const existing = await db.select().from(reactions).where(condition);
  
  if (existing.length > 0) {
    await db.delete(reactions).where(condition);
    
    // Update like count
    if (postId) {
      const post = await getPostById(postId);
      if (post) {
        await updatePost(postId, { likeCount: Math.max(0, post.likeCount - 1) });
      }
    } else if (commentId) {
      const comment = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1);
      if (comment.length > 0) {
        await updateComment(commentId, { likeCount: Math.max(0, comment[0].likeCount - 1) });
      }
    }
  }

  return existing.length > 0;
}

export async function hasUserReacted(userId: number, postId?: number, commentId?: number) {
  const db = await getDb();
  if (!db) return false;

  let condition;
  if (postId) {
    condition = and(eq(reactions.userId, userId), eq(reactions.postId, postId));
  } else if (commentId) {
    condition = and(eq(reactions.userId, userId), eq(reactions.commentId, commentId));
  } else {
    return false;
  }
  
  const result = await db.select().from(reactions).where(condition).limit(1);
  return result.length > 0;
}

// Communities queries
export async function createCommunity(community: InsertCommunity) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(communities).values(community);
}

export async function getCommunityBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(communities).where(eq(communities.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getCommunityById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(communities).where(eq(communities.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function searchCommunities(query: string, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(communities).where(like(communities.name, `%${query}%`)).limit(limit);
}

export async function getAllCommunities(limit: number = 20, offset: number = 0) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(communities).limit(limit).offset(offset);
}

// Community members queries
export async function joinCommunity(userId: number, communityId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db.select().from(communityMembers).where(and(eq(communityMembers.userId, userId), eq(communityMembers.communityId, communityId))).limit(1);
  
  if (existing.length === 0) {
    await db.insert(communityMembers).values({ userId, communityId });
    
    const community = await getCommunityById(communityId);
    if (community) {
      await db.update(communities).set({ memberCount: community.memberCount + 1 }).where(eq(communities.id, communityId));
    }
  }
}

export async function leaveCommunity(userId: number, communityId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(communityMembers).where(and(eq(communityMembers.userId, userId), eq(communityMembers.communityId, communityId)));
  
  const community = await getCommunityById(communityId);
  if (community) {
    await db.update(communities).set({ memberCount: Math.max(0, community.memberCount - 1) }).where(eq(communities.id, communityId));
  }
}

export async function getUserCommunities(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const membershipIds = await db.select({ communityId: communityMembers.communityId }).from(communityMembers).where(eq(communityMembers.userId, userId));
  
  if (membershipIds.length === 0) return [];
  
  const communityIds = membershipIds.map(m => m.communityId);
  return await db.select().from(communities).where(eq(communities.id, communityIds[0])); // Simplified for now
}

export async function searchPosts(query: string, limit: number = 20) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(posts).where(or(like(posts.title, `%${query}%`), like(posts.content, `%${query}%`))).limit(limit);
}
