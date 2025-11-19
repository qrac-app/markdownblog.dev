'use client';

import IconFile from '~icons/lucide/file.jsx';
import IconFolder from '~icons/lucide/folder.jsx';
import IconFolderOpen from '~icons/lucide/folder-open.jsx';
import { AnimatePresence, motion } from 'motion/react';
import {
  type ComponentProps,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useId,
  useEffect,
  useState,
} from 'react';
import { cn } from '~/lib/utils';
import IconChevronRight from '~icons/lucide/chevron-right.jsx';
import { useMemo } from 'react';
import { useEditorData, countProjectsByCompany, countBlogsByProject, countPostsByBlog } from './hooks/useEditorData';
import { useEditorSelection } from './hooks/useEditorSelection';
import { CompanyActions, ProjectActions, BlogActions, PostActions } from './node-actions';

type TreeContextType = {
  expandedIds: Set<string>;
  selectedIds: string[];
  toggleExpanded: (nodeId: string) => void;
  handleSelection: (nodeId: string, ctrlKey: boolean) => void;
  showLines?: boolean;
  showIcons?: boolean;
  selectable?: boolean;
  multiSelect?: boolean;
  indent?: number;
  animateExpand?: boolean;
};

const TreeContext = createContext<TreeContextType | undefined>(undefined);

const useTree = () => {
  const context = useContext(TreeContext);
  if (!context) {
    throw new Error('Tree components must be used within a TreeProvider');
  }
  return context;
};

type TreeNodeContextType = {
  nodeId: string;
  level: number;
  isLast: boolean;
  parentPath: boolean[];
  hasChildren: boolean;
};

const TreeNodeContext = createContext<TreeNodeContextType | undefined>(
  undefined,
);

const useTreeNode = () => {
  const context = useContext(TreeNodeContext);
  if (!context) {
    throw new Error('TreeNode components must be used within a TreeNode');
  }
  return context;
};

export type TreeProviderProps = {
  children: ReactNode;
  defaultExpandedIds?: string[];
  showLines?: boolean;
  showIcons?: boolean;
  selectable?: boolean;
  multiSelect?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  indent?: number;
  animateExpand?: boolean;
  className?: string;
};

export const TreeProvider = ({
  children,
  defaultExpandedIds = [],
  showLines = true,
  showIcons = true,
  selectable = true,
  multiSelect = false,
  selectedIds,
  onSelectionChange,
  indent = 20,
  animateExpand = true,
  className,
}: TreeProviderProps) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    new Set(defaultExpandedIds),
  );
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>(
    selectedIds ?? [],
  );

  const isControlled =
    selectedIds !== undefined && onSelectionChange !== undefined;
  const currentSelectedIds = isControlled ? selectedIds : internalSelectedIds;

  const toggleExpanded = useCallback((nodeId: string) => {
    setExpandedIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  }, []);

  const handleSelection = useCallback(
    (nodeId: string, ctrlKey = false) => {
      if (!selectable) {
        return;
      }

      let newSelection: string[];

      if (multiSelect && ctrlKey) {
        newSelection = currentSelectedIds.includes(nodeId)
          ? currentSelectedIds.filter((id) => id !== nodeId)
          : [...currentSelectedIds, nodeId];
      } else {
        newSelection = currentSelectedIds.includes(nodeId) ? [] : [nodeId];
      }

      if (isControlled) {
        onSelectionChange?.(newSelection);
      } else {
        setInternalSelectedIds(newSelection);
      }
    },
    [
      selectable,
      multiSelect,
      currentSelectedIds,
      isControlled,
      onSelectionChange,
    ],
  );

  useEffect(() => {
    if (defaultExpandedIds.length === 0) return;
    setExpandedIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const id of defaultExpandedIds) {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [defaultExpandedIds]);

  return (
    <TreeContext.Provider
      value={{
        expandedIds,
        selectedIds: currentSelectedIds,
        toggleExpanded,
        handleSelection,
        showLines,
        showIcons,
        selectable,
        multiSelect,
        indent,
        animateExpand,
      }}
    >
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className={cn('w-full', className)}
        initial={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        {children}
      </motion.div>
    </TreeContext.Provider>
  );
};

export type TreeViewProps = HTMLAttributes<HTMLDivElement>;

export const TreeView = ({ className, children, ...props }: TreeViewProps) => (
  <div className={cn('p-2', className)} {...props}>
    {children}
  </div>
);

export type TreeNodeProps = HTMLAttributes<HTMLDivElement> & {
  nodeId?: string;
  level?: number;
  isLast?: boolean;
  parentPath?: boolean[];
  children?: ReactNode;
  hasChildren?: boolean;
};

export const TreeNode = ({
  nodeId: providedNodeId,
  level = 0,
  isLast = false,
  parentPath = [],
  children,
  className,
  onClick,
  hasChildren = false,
  ...props
}: TreeNodeProps) => {
  const generatedId = useId();
  const nodeId = providedNodeId ?? generatedId;

  // Build the parent path - mark positions where the parent was the last child
  const currentPath = level === 0 ? [] : [...parentPath];
  if (level > 0 && parentPath.length < level - 1) {
    // Fill in missing levels with false (not last)
    while (currentPath.length < level - 1) {
      currentPath.push(false);
    }
  }
  if (level > 0) {
    currentPath[level - 1] = isLast;
  }

  return (
    <TreeNodeContext.Provider
      value={{
        nodeId,
        level,
        isLast,
        parentPath: currentPath,
        hasChildren,
      }}
    >
      <div className={cn('select-none', className)} {...props}>
        {children}
      </div>
    </TreeNodeContext.Provider>
  );
};

export type TreeNodeTriggerProps = ComponentProps<typeof motion.div>;

export const TreeNodeTrigger = ({
  children,
  className,
  onClick,
  ...props
}: TreeNodeTriggerProps) => {
  const { selectedIds, toggleExpanded, indent } = useTree();
  const { nodeId, level, hasChildren } = useTreeNode();
  const isSelected = selectedIds.includes(nodeId);

  return (
    <div className="relative flex items-center py-0.5">
      <TreeLines />
      <motion.div
        className={cn(
          'group relative inline-flex cursor-pointer items-center px-3 py-2 transition-all duration-300 h-10 w-full min-w-0 max-w-full overflow-hidden',
          'bg-linear-to-r from-muted/40 via-muted/20 to-muted/40 backdrop-blur-sm',
          'hover:from-accent/30 hover:via-accent/20 hover:to-accent/30 hover:shadow-lg hover:shadow-accent/20',
          'border border-border/50 hover:border-accent/50 rounded-lg',

          isSelected && 'bg-linear-to-r from-accent/80 via-accent/60 to-accent/80 text-accent-foreground shadow-lg shadow-accent/30 border-accent',
          className,
        )}
        onClick={(e) => {
          if (hasChildren) {
            toggleExpanded(nodeId);
          } else {
            onClick?.(e);
          }
        }}
        style={{ marginLeft: level * (indent ?? 0) }}
        {...props}
      >
        <div className="flex w-full items-center gap-1 overflow-hidden">
          {children as ReactNode}
        </div>
      </motion.div>
    </div>
  );
};

export const TreeLines = () => {
  const { showLines, indent } = useTree();
  const { level, isLast, hasChildren } = useTreeNode();

  if (!showLines || level === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute left-0 top-0 h-11 flex items-center">
      {Array.from({ length: level }, (_, index) => {
        const indentVal = indent ?? 0;
        const left = index * indentVal + indentVal / 2;
        const isAncestor = index < level - 1;
        if (isAncestor) {
          return (
            <div
              key={`v-${index}`}
              className="absolute top-0 w-px bg-muted-foreground/25"
              style={{ left, height: 'calc(100% + 0.25rem)' }}
            />
          );
        }

        // Current level vertical: full height unless this is the last item without children
        if (isLast && !hasChildren) {
          return (
            <div
              key={`v-${index}`}
              className="absolute top-0 w-px bg-muted-foreground/25"
              style={{ left, height: '50%' }}
            />
          );
        }
        return (
          <div
            key={`v-${index}`}
            className="absolute top-0 bottom-0 w-px bg-muted-foreground/25"
            style={{ left }}
          />
        );
      })}

      {/* Horizontal connector from current level to label */}
      <div
        className="absolute h-px bg-muted-foreground/25"
        style={{
          top: '50%',
          left: (level - 1) * (indent ?? 0) + (indent ?? 0) / 2,
          width: (indent ?? 0) / 2,
          transform: 'translateY(-1px)',
        }}
      />
    </div>
  );
};

export type TreeNodeContentProps = ComponentProps<typeof motion.div> & {
  hasChildren?: boolean;
};

export const TreeNodeContent = ({
  children,
  hasChildren = false,
  className,
  ...props
}: TreeNodeContentProps) => {
  const { animateExpand, expandedIds } = useTree();
  const { nodeId } = useTreeNode();
  const isExpanded = expandedIds.has(nodeId);

  return (
    <AnimatePresence>
      {hasChildren && isExpanded && (
        <motion.div
          animate={{ height: 'auto', opacity: 1 }}
          className="overflow-hidden"
          exit={{ height: 0, opacity: 0 }}
          initial={{ height: 0, opacity: 0 }}
          transition={{
            duration: animateExpand ? 0.3 : 0,
            ease: 'easeInOut',
          }}
        >
          <motion.div
            animate={{ y: 0 }}
            className={className}
            exit={{ y: -10 }}
            initial={{ y: -10 }}
            transition={{
              duration: animateExpand ? 0.2 : 0,
              delay: animateExpand ? 0.1 : 0,
            }}
            {...props}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export type TreeExpanderProps = ComponentProps<typeof motion.div> & {
  hasChildren?: boolean;
};

export const TreeExpander = ({
  hasChildren = false,
  className,
  onClick,
  ...props
}: TreeExpanderProps) => {
  const { expandedIds, toggleExpanded } = useTree();
  const { nodeId } = useTreeNode();
  const isExpanded = expandedIds.has(nodeId);

  if (!hasChildren) {
    return <div className="h-4 w-4" />;
  }

  return (
    <motion.div
      animate={{ rotate: isExpanded ? 90 : 0 }}
      className={cn(
        'flex h-4 w-4 cursor-pointer items-center justify-center',
        className,
      )}
      onClick={(e) => {
        e.stopPropagation();
        toggleExpanded(nodeId);
        onClick?.(e);
      }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      {...props}
    >
      <IconChevronRight className="text-muted-foreground h-3 w-3" />
    </motion.div>
  );
};

export type TreeIconProps = ComponentProps<typeof motion.div> & {
  icon?: ReactNode;
  hasChildren?: boolean;
};

export const TreeIcon = ({
  icon,
  hasChildren = false,
  className,
  ...props
}: TreeIconProps) => {
  const { showIcons, expandedIds } = useTree();
  const { nodeId } = useTreeNode();
  const isExpanded = expandedIds.has(nodeId);

  if (!showIcons) {
    return null;
  }

  const getDefaultIcon = () =>
    hasChildren ? (
      isExpanded ? (
        <IconFolderOpen className="h-4 w-4" />
      ) : (
        <IconFolder className="h-4 w-4" />
      )
    ) : (
      <IconFile className="h-4 w-4" />
    );

  return (
    <motion.div
      className={cn(
        'text-muted-foreground mr-1 flex h-4 w-4 items-center justify-center',
        className,
      )}
      transition={{ duration: 0.15 }}
      whileHover={{ scale: 1.1 }}
      {...props}
    >
      {icon || getDefaultIcon()}
    </motion.div>
  );
};

export type TreeLabelProps = HTMLAttributes<HTMLSpanElement>;

export const TreeLabel = ({ className, ...props }: TreeLabelProps) => (
  <span className={cn('font flex-1 min-w-0 truncate text-sm', className)} {...props} />
);

// Overview tree for companies → projects → blogs → posts with counts and selection wiring
export function EditorOverview() {
  const { companies, projects, blogs, posts } = useEditorData();
  const { search, selectPost } = useEditorSelection();

  const projectsByCompany = useMemo(() => {
    const map = new Map<string, typeof projects>();
    for (const p of projects) {
      const arr = map.get(p.companyId) ?? [];
      arr.push(p);
      map.set(p.companyId, arr);
    }
    // sort most recent first
    for (const [key, arr] of map) {
      arr.sort((a, b) => b.createdAt - a.createdAt);
      map.set(key, arr);
    }
    return map;
  }, [projects]);

  const blogsByProject = useMemo(() => {
    const map = new Map<string, typeof blogs>();
    for (const b of blogs) {
      const arr = map.get(b.projectId) ?? [];
      arr.push(b);
      map.set(b.projectId, arr);
    }
    for (const [key, arr] of map) {
      arr.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      map.set(key, arr);
    }
    return map;
  }, [blogs]);

  const postsByBlog = useMemo(() => {
    const map = new Map<string, typeof posts>();
    for (const p of posts) {
      const arr = map.get(p.blogId) ?? [];
      arr.push(p);
      map.set(p.blogId, arr);
    }
    for (const [key, arr] of map) {
      arr.sort((a, b) => b.createdAt - a.createdAt);
      map.set(key, arr);
    }
    return map;
  }, [posts]);

  const projectsCount = useMemo(() => countProjectsByCompany(projects), [projects]);
  const blogsCount = useMemo(() => countBlogsByProject(blogs), [blogs]);
  const postsCount = useMemo(() => countPostsByBlog(posts), [posts]);

  const selectedIds = useMemo(() => {
    // Prefer deepest selection for highlighting
    return [search.postId ?? search.blogId ?? search.projectId ?? search.companyId].filter(Boolean) as string[];
  }, [search]);

  const defaultExpandedIds = useMemo(() => {
    // Expand ancestors so the selected item is visible on deep links
    return [search.companyId, search.projectId, search.blogId].filter(Boolean) as string[];
  }, [search.companyId, search.projectId, search.blogId]);

  return (
    <TreeProvider
      showLines
      showIcons
      selectable
      selectedIds={selectedIds}
      onSelectionChange={() => { /* controlled via URL state */ }}
      defaultExpandedIds={defaultExpandedIds}
      indent={20}
      animateExpand
    >
      <TreeView className="pl-0 min-h-0 overflow-y-auto overflow-x-hidden">
        {companies
          .slice()
          .sort((a, b) => b.createdAt - a.createdAt)
          .map((company, cIdx) => {
            const companyProjects = projectsByCompany.get(company._id) ?? [];
            const companyProjectsCount = projectsCount.get(company._id) ?? 0;
            return (
                <TreeNode key={company._id} nodeId={company._id} level={0} isLast={cIdx === companies.length - 1} hasChildren={companyProjects.length > 0}>
                <TreeNodeTrigger>
                  <TreeExpander hasChildren={companyProjects.length > 0} />
                  <TreeIcon hasChildren icon={<IconFolder />} />
                  <TreeLabel>
                    {company.name} ({companyProjectsCount})
                  </TreeLabel>
                  <CompanyActions company={company} />
                </TreeNodeTrigger>
                <TreeNodeContent hasChildren={companyProjects.length > 0}>
                  {companyProjects.map((project, pIdx) => {
                    const projectBlogs = blogsByProject.get(project._id) ?? [];
                    const projectBlogsCount = blogsCount.get(project._id) ?? 0;
                    return (
                      <TreeNode
                        key={project._id}
                        nodeId={project._id}
                        level={1}
                        isLast={pIdx === companyProjects.length - 1}
                        hasChildren={projectBlogs.length > 0}
                      >
                        <TreeNodeTrigger>
                          <TreeExpander hasChildren={projectBlogs.length > 0} />
                          <TreeIcon hasChildren icon={<IconFolder />} />
                          <TreeLabel>
                            {project.title} ({projectBlogsCount})
                          </TreeLabel>
                          <ProjectActions project={project} />
                        </TreeNodeTrigger>
                        <TreeNodeContent hasChildren={projectBlogs.length > 0}>
                          {projectBlogs.map((blog, bIdx) => {
                            const blogPosts = postsByBlog.get(blog._id) ?? [];
                            const blogPostsCount = postsCount.get(blog._id) ?? 0;
                            return (
                              <TreeNode
                                key={blog._id}
                                nodeId={blog._id}
                                level={2}
                                isLast={bIdx === projectBlogs.length - 1}
                                hasChildren={blogPosts.length > 0}
                              >
                                <TreeNodeTrigger>
                                  <TreeExpander hasChildren={blogPosts.length > 0} />
                                  <TreeIcon hasChildren icon={<IconFolder />} />
                                  <TreeLabel>
                                    {blog.title} ({blogPostsCount})
                                  </TreeLabel>
                                  <BlogActions blog={blog} />
                                </TreeNodeTrigger>
                                <TreeNodeContent hasChildren={blogPosts.length > 0}>
                                  {blogPosts.map((post, sIdx) => (
                                    <TreeNode
                                      key={post._id}
                                      nodeId={post._id}
                                      level={3}
                                      isLast={sIdx === blogPosts.length - 1}
                                      hasChildren={false}
                                    >
                                      <TreeNodeTrigger onClick={() => selectPost(post._id, blog._id, project._id, company._id)}>
                                        <TreeIcon icon={<IconFile />} />
                                        <TreeLabel>{post.title}</TreeLabel>
                                        <PostActions post={post} />
                                      </TreeNodeTrigger>
                                    </TreeNode>
                                  ))}
                                </TreeNodeContent>
                              </TreeNode>
                            );
                          })}
                        </TreeNodeContent>
                      </TreeNode>
                    );
                  })}
                </TreeNodeContent>
              </TreeNode>
            );
          })}
      </TreeView>
    </TreeProvider>
  );
}
