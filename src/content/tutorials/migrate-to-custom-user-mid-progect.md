---
title: Migrating to a Custom User Model mid-project in Django
dateCreated: 2020-11-19
dateUpdated: 2026-12-23
published: true
slug: custom-user-model-mid-project-django
icon: ./icons/bird.png
unsplashImageID: FiMvNM44-IE
tags:
    - django
    - python
    - database
    - authentication
    - migration
category: Django
type: tutorial
twitterLink: "https://twitter.com/rasulkireev/status/1329393168840871936"
description: Forgot to create a Custom User Model before the first migration in Django? Here is how to switch mid-project and keep your users, groups and permissions.
---

Whenever you are building a site with [Django](https://www.djangoproject.com) that will have user authentication, it is recommended to create a [Custom User Model](https://docs.djangoproject.com/en/dev/topics/auth/customizing/) before the first migration. Sometimes you forget to do that. In this case, you have to follow a strict procedure, which I'll show you in the post.

This [issue was discussed at length](https://code.djangoproject.com/ticket/25313) by the Django community. There is now a consensus about the best and the least painful way to do that. I'd like to take that discussion and summarize it into a set of actionable steps.

### 1. Create the `users` app

Make sure you are inside your project directory.
```bash
python manage.py startapp users
```

Then, add the following to the models.py:
```python
from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    class Meta:
        db_table = 'auth_user'

```

If you don't specify the table name, you'll receive an error:
> django.db.utils.OperationalError: no such table: users_user

Keep the class name `User`. The existing group and permission tables (`auth_user_groups` and `auth_user_user_permissions`) have a `user_id` column. If you call the model something else, like `CustomUser`, Django looks for `customuser_id` instead, and `user.groups` fails with `no such column: auth_user_groups.customuser_id`.

Then, register the new Model in the admin panel:

```python
# In users/admin.py
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User

class CustomUserAdmin(UserAdmin):
    model = User

admin.site.register(User, CustomUserAdmin)
```

### 2. Update `settings.py` file
* In `settings.py` add to `INSTALLED_APPS` (`"users.apps.UsersConfig",`)
* Add a `AUTH_USER_MODEL = 'users.User'` line to the bottom of the `settings.py` file.

### 3. Replace User imports
In your project code, replace all imports of the Django User model:
```python
from django.contrib.auth.models import User
```
with the new, custom one:
```python
from users.models import User
```

In a `ForeignKey`, you can also point to `settings.AUTH_USER_MODEL` instead of importing the model.

### 4. Delete Old Migrations
Commit your code and back up your database before this step.

Run the following two commands in your terminal, from the root of your project:

1. `find . -path "*/migrations/*.py" -not -name "__init__.py" -not -path "*/site-packages/*" -delete`
2. `find . -path "*/migrations/*.pyc" -not -path "*/site-packages/*" -delete`

The `site-packages` exclusion matters if your virtual environment lives inside the project folder (for example, `.venv`). Without it, these commands also delete Django's own migration files, and every `manage.py` command fails with `No module named 'django.db.migrations.migration'`.

### 5. Create New Migrations
```
python manage.py makemigrations
```

### 6. Truncate (delete) contents of the migrations table

You will need to do this manually by going inside your database (Postgres, sqlite3, MySQL, etc.).

I was using sqlite3 at the time, so I had to do the following:
```
# login into the sqlite database
sqlite3 db.sqlite3
# Then run the following
> DELETE FROM django_migrations;
> .quit
```

If you are using Postgres, you will have to first login into your database and then run:

```
TRUNCATE TABLE django_migrations;
```

### 7. Fake apply new migrations
```bash
python manage.py migrate --fake
```

### 8. Move the user permissions to the new model
Django stores permissions like "Can change user" against the app the model lives in, and that is still `auth`. Skip this step and staff users who are not superusers lose access to users in the admin, even though the permission still shows on their account.

Run this right after the previous step, before you run `migrate` again:

```bash
python manage.py shell -c "
from django.contrib.contenttypes.models import ContentType

ContentType.objects.filter(app_label='auth', model='user').update(app_label='users')
"
```

If you get a unique constraint error, `migrate` has already been run again and created a second set of user permissions. In that case, copy what your users and groups had over to the new set. Nothing is deleted:

```bash
python manage.py shell -c "
from django.contrib.auth.models import Permission

for old in Permission.objects.filter(content_type__app_label='auth', content_type__model='user'):
    new = Permission.objects.get(content_type__app_label='users', content_type__model='user', codename=old.codename)
    new.user_set.add(*old.user_set.all())
    new.group_set.add(*old.group_set.all())
"
```

If your code or templates check these permissions by name, change `auth.change_user` to `users.change_user` (same for `add_user`, `delete_user` and `view_user`).

### 9. Test
```bash
python manage.py runserver
```

This should be it. If you went through each step sequentially, your app should be using a Custom User Model. Congrats!

## Bonus Video

If you prefer a more visual approach, I've made a video that shows how to migrate to a Custom User Model mid-project.

https://www.youtube.com/watch?v=k0GwrwC5uuo
