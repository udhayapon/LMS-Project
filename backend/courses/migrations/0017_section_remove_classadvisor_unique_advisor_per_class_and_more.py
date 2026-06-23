import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('courses', '0016_classadvisor_classadvisor_unique_advisor_per_class'),
    ]

    operations = [
        migrations.CreateModel(
            name='Section',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=5)),
                ('year', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='sections', to='courses.year')),
            ],
            options={
                'ordering': ['name'],
            },
        ),
        migrations.AddConstraint(
            model_name='section',
            constraint=models.UniqueConstraint(fields=('year', 'name'), name='unique_section_per_year'),
        ),
        migrations.RemoveConstraint(
            model_name='classadvisor',
            name='unique_advisor_per_class',
        ),
        migrations.RemoveField(
            model_name='classadvisor',
            name='year',
        ),
        migrations.AddField(
            model_name='classadvisor',
            name='section',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='class_advisors', to='courses.section'),
        ),
        migrations.AddConstraint(
            model_name='classadvisor',
            constraint=models.UniqueConstraint(fields=('section',), name='unique_advisor_per_section'),
        ),
    ]