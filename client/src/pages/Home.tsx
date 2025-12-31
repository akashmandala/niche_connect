import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { Heart, MessageCircle, Share2, Search, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { Link } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");

  const { data: feedPosts, isLoading: feedLoading } = trpc.post.getFeed.useQuery(
    { limit: 20, offset: 0 },
    { enabled: isAuthenticated }
  );

  const createPostMutation = trpc.post.create.useMutation();

  const handleCreatePost = async () => {
    if (!postTitle.trim() || !postContent.trim()) return;
    
    try {
      await createPostMutation.mutateAsync({
        title: postTitle,
        content: postContent,
      });
      setPostTitle("");
      setPostContent("");
      setShowCreatePost(false);
    } catch (error) {
      console.error("Failed to create post:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-2xl text-memphis">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur border-b-2 border-black/10">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-memphis font-black">
              NC
            </div>
            <h1 className="text-2xl text-memphis">NicheConnect</h1>
          </div>

          <div className="flex-1 max-w-md mx-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search communities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-black/20 focus:border-black"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <button
                  onClick={() => setShowCreatePost(!showCreatePost)}
                  className="btn-primary flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Post
                </button>
                <Link href="/profile">
                  <Button variant="outline">Profile</Button>
                </Link>
              </>
            ) : (
              <a href={getLoginUrl()}>
                <Button className="btn-primary">Login</Button>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Create Post Modal */}
      {showCreatePost && isAuthenticated && (
        <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center">
          <div className="memphis-card max-w-2xl w-full mx-4">
            <h2 className="text-2xl text-memphis mb-4">Create a Post</h2>
            <input
              type="text"
              placeholder="Post title..."
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              className="w-full mb-4 px-4 py-3 rounded-xl border-2 border-black/20 focus:border-black"
            />
            <textarea
              placeholder="Share your thoughts..."
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              rows={6}
              className="w-full mb-4 px-4 py-3 rounded-xl border-2 border-black/20 focus:border-black"
            />
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={() => setShowCreatePost(false)}
              >
                Cancel
              </Button>
              <button
                onClick={handleCreatePost}
                className="btn-primary"
                disabled={createPostMutation.isPending}
              >
                {createPostMutation.isPending ? "Posting..." : "Post"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Feed */}
          <div className="lg:col-span-2">
            <div className="space-y-6">
              {feedLoading ? (
                <div className="text-center py-12">
                  <div className="animate-pulse text-xl text-memphis">
                    Loading posts...
                  </div>
                </div>
              ) : feedPosts && feedPosts.length > 0 ? (
                feedPosts.map((post) => (
                  <div key={post.id} className="memphis-card">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl text-memphis">{post.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          Posted by User #{post.userId}
                        </p>
                      </div>
                    </div>

                    <p className="text-foreground mb-6 line-clamp-3">
                      {post.content}
                    </p>

                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="w-full h-64 object-cover rounded-lg mb-6"
                      />
                    )}

                    <div className="flex items-center justify-between pt-4 border-t-2 border-black/10">
                      <div className="flex items-center gap-6">
                        <button className="flex items-center gap-2 text-muted-foreground hover:text-primary transition">
                          <Heart className="w-5 h-5" />
                          <span className="text-sm font-medium">
                            {post.likeCount}
                          </span>
                        </button>
                        <button className="flex items-center gap-2 text-muted-foreground hover:text-secondary transition">
                          <MessageCircle className="w-5 h-5" />
                          <span className="text-sm font-medium">
                            {post.commentCount}
                          </span>
                        </button>
                      </div>
                      <button className="flex items-center gap-2 text-muted-foreground hover:text-accent transition">
                        <Share2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="memphis-card text-center py-12">
                  <p className="text-lg text-muted-foreground">
                    No posts yet. Be the first to share!
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Trending Communities */}
            <div className="memphis-card">
              <h2 className="text-xl text-memphis mb-4">Trending</h2>
              <div className="space-y-3">
                {["Design", "Tech", "Art", "Music", "Photography"].map(
                  (community) => (
                    <div
                      key={community}
                      className="p-3 rounded-lg bg-muted hover:bg-primary/20 transition cursor-pointer"
                    >
                      <p className="font-semibold text-foreground">
                        #{community}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        1.2K members
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Memphis Decorations */}
            <div className="relative h-40">
              <div className="shape-mint-circle top-0 right-0 w-24 h-24 opacity-60" />
              <div className="shape-lilac-circle bottom-0 left-0 w-20 h-20 opacity-60" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="accent-dots justify-center mb-2">
                    <div className="accent-dot" />
                    <div className="accent-dot" />
                    <div className="accent-dot" />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">
                    Memphis Design
                  </p>
                </div>
              </div>
            </div>

            {/* About */}
            <div className="memphis-card bg-accent/30">
              <h3 className="text-lg text-memphis mb-2">About</h3>
              <p className="text-sm text-foreground">
                NicheConnect is a vibrant community platform for creative minds
                to share, connect, and inspire.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
